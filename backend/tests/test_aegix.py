"""Comprehensive pytest suite for AEGIX FastAPI backend, analyzers, SSRF guard, DB, and Hindsight."""

from __future__ import annotations

import os
import time
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

import pytest
from fastapi.testclient import TestClient

os.environ["DISABLE_SQLALCHEMY_CEXT"] = "1"

from app.core.config import get_settings  # noqa: E402
from app.database.db import reset_engine_for_tests  # noqa: E402
from app.database.seed import seed_demo_data_if_empty  # noqa: E402
from app.main import create_app  # noqa: E402
from app.services.investigation_service import create_demo_apk_bytes  # noqa: E402


@pytest.fixture()
def client(tmp_path):
    db_file = tmp_path / "test_aegix.db"
    reset_engine_for_tests(f"sqlite:///{db_file}")
    seed_demo_data_if_empty()
    app = create_app()
    with TestClient(app) as tc:
        yield tc


def test_health_and_dashboard_summary(client: TestClient):
    resp = client.get("/api/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "ok"
    assert body["database_ok"] is True
    assert body["androguard_available"] is True

    dash = client.get("/api/dashboard/summary")
    assert dash.status_code == 200
    d = dash.json()
    assert d["total_investigations"] >= 4
    assert d["has_demo_records"] is True
    assert len(d["risk_distribution"]) == 4


def test_apk_validation_rejects_bad_files(client: TestClient):
    r1 = client.post(
        "/api/analyze/apk",
        files={"file": ("malware.exe", b"MZ\x90\x00", "application/octet-stream")},
    )
    assert r1.status_code == 400
    assert ".apk" in r1.json()["detail"]

    r2 = client.post(
        "/api/analyze/apk",
        files={"file": ("fake.apk", b"NOT_A_ZIP_HEADER", "application/octet-stream")},
    )
    assert r2.status_code == 400
    assert "ZIP/APK" in r2.json()["detail"]


def test_apk_upload_async_pipeline_and_report(client: TestClient):
    filename, apk_bytes = create_demo_apk_bytes("banking")
    resp = client.post(
        "/api/analyze/apk",
        files={"file": (filename, apk_bytes, "application/vnd.android.package-archive")},
    )
    assert resp.status_code == 202
    case_id = resp.json()["case_id"]

    # Poll until completed
    final = None
    for _ in range(25):
        detail = client.get(f"/api/investigations/{case_id}")
        assert detail.status_code == 200
        data = detail.json()
        if data["status"] == "completed":
            final = data
            break
        time.sleep(0.1)

    assert final is not None
    assert final["classification"] in {"suspicious", "high_risk"}
    assert final["apk_metadata"]["package_name"] == "com.demo.wallet.criticalupdate"
    assert final["historical_match_count"] >= 1

    rep = client.get(f"/api/reports/{case_id}")
    assert rep.status_code == 200
    assert rep.json()["case_id"] == case_id
    assert len(rep.json()["recommended_defensive_actions"]) >= 1


@pytest.mark.parametrize(
    "blocked_url",
    [
        "http://localhost:8000/admin",
        "http://127.0.0.1/secret",
        "http://169.254.169.254/latest/meta-data/",
        "http://10.0.0.5/internal",
        "http://192.168.1.10/",
        "ftp://files.example.test/payload",
    ],
)
def test_url_ssrf_guard_blocks_restricted_targets(client: TestClient, blocked_url: str):
    resp = client.post(
        "/api/analyze/url",
        json={"url": blocked_url, "perform_network_checks": False},
    )
    assert resp.status_code == 400


def test_url_analysis_and_history_persistence(client: TestClient):
    resp = client.post(
        "/api/analyze/url",
        json={
            "url": "https://xn--securebank-verify-8qa.test/login/confirm",
            "perform_network_checks": False,
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["sample_type"] == "website"
    assert data["url_metadata"]["is_punycode"] is True
    assert data["classification"] in {"suspicious", "high_risk"}

    # Verify history search & filter finds the newly persisted case
    hist = client.get("/api/investigations", params={"sample_type": "website", "search": data["case_id"]})
    assert hist.status_code == 200
    items = hist.json()
    assert len(items) == 1
    assert items[0]["case_id"] == data["case_id"]


def test_hindsight_demo_mode_honesty_and_live_sdk_integration(client: TestClient, monkeypatch):
    # 1. Unconfigured -> explicit demo_mode, never fake live connection
    st = client.get("/api/memory/status").json()
    assert st["connected"] is False
    assert st["mode"] == "demo_mode"

    rec = client.post("/api/memory/recall", json={"query": "securebank", "limit": 4})
    assert rec.status_code == 200
    assert rec.json()["operation"]["mode"] == "demo_mode"

    ref = client.post("/api/memory/reflect", json={"query": "Summarize securebank overlap"})
    assert ref.status_code == 200
    assert ref.json()["operation"]["mode"] == "demo_mode"

    # 2. Configured live Hindsight SDK calls (mocking official Hindsight client)
    monkeypatch.setenv("HINDSIGHT_BASE_URL", "https://api.hindsight.vectorize.io")
    monkeypatch.setenv("HINDSIGHT_API_KEY", "hsk_test_dummy")
    get_settings.cache_clear()
    try:
        mock_client = MagicMock()
        mock_client.get_version.return_value = SimpleNamespace(version="1.3.0")
        mock_client.recall.return_value = SimpleNamespace(
            results=[
                SimpleNamespace(
                    id="mem-1",
                    text="Observed CERT-DEMO-001 in AEG-2026-001",
                    type="world_fact",
                    metadata={"case_id": "AEG-2026-001"},
                    document_id="AEG-2026-001",
                    context="aegix_investigation:apk",
                    entities=[],
                    mentioned_at="2026-12-18T00:00:00Z",
                )
            ]
        )
        mock_client.reflect.return_value = SimpleNamespace(
            text="Both samples share CERT-DEMO-001.",
            based_on=[SimpleNamespace(id="mem-1", text="Observed CERT-DEMO-001", type="world_fact")],
        )
        mock_client.retain.return_value = SimpleNamespace(items_count=1)

        with patch("app.memory.hindsight_service.Hindsight", return_value=mock_client):
            live_st = client.get("/api/memory/status").json()
            assert live_st["connected"] is True
            assert live_st["mode"] == "live_hindsight"

            live_rec = client.post("/api/memory/recall", json={"query": "CERT-DEMO-001"}).json()
            assert live_rec["operation"]["mode"] == "live_hindsight"
            assert live_rec["operation"]["status"] == "success"
            assert len(live_rec["results"]) == 1

            live_ref = client.post("/api/memory/reflect", json={"query": "What connects these?"}).json()
            assert live_ref["operation"]["mode"] == "live_hindsight"
            assert "CERT-DEMO-001" in live_ref["reflection"]["text"]

            live_ret = client.post(
                "/api/memory/retain",
                json={"case_id": "AEG-2026-001", "analyst_feedback": "Verified test"},
            ).json()
            assert live_ret["mode"] == "live_hindsight"
            assert live_ret["status"] == "success"
    finally:
        get_settings.cache_clear()
