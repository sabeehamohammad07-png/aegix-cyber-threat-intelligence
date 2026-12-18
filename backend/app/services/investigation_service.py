"""Investigation orchestration service: async APK pipeline, URL pipeline, and dashboard aggregation."""

from __future__ import annotations

import io
import json
import zipfile
from collections import Counter, defaultdict
from datetime import datetime, timezone
from typing import Dict, List, Optional

from app.analyzers.apk_analyzer import analyze_apk_bytes
from app.analyzers.url_analyzer import analyze_url_target
from app.core.config import get_settings
from app.core.security import compute_sha256, validate_apk_upload
from app.database.db import (
    get_investigation,
    list_hindsight_operations,
    list_investigations,
    next_case_id,
    save_investigation,
)
from app.intelligence.correlation_engine import correlate_with_history
from app.memory.hindsight_service import hindsight_service
from app.models.schemas import (
    AnalysisStatus,
    DashboardSummaryResponse,
    EvidenceProvenance,
    HistoricalMatch,
    IndicatorItem,
    InvestigationRecord,
    MemoryStatus,
    RiskClassification,
    SampleType,
)
from app.reports.report_builder import build_structured_report
from app.services.ai_reasoning import generate_contextual_reasoning


def _utc_now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def create_demo_apk_bytes(variant: str = "banking") -> tuple[str, bytes]:
    """
    Build a harmless synthetic .apk ZIP archive in memory for interactive demonstrations.
    Contains no executable Dalvik payload, only manifest metadata and test strings.
    """
    buf = io.BytesIO()
    if variant == "clean":
        filename = "demo-notes-utility.apk"
        manifest = {
            "package_name": "com.demo.notesutility",
            "app_name": "Demo Notes Utility",
            "version_name": "1.2.0-demo",
            "version_code": "120",
            "min_sdk": "26",
            "target_sdk": "34",
            "permissions": [
                "android.permission.INTERNET",
                "android.permission.ACCESS_NETWORK_STATE",
            ],
            "activities": ["com.demo.notesutility.MainActivity"],
            "services": [],
            "receivers": [],
            "signing_certificate": "CERT-DEMO-CLEAN-4412AB",
            "cert_subject": "CN=Demo Open Utility",
        }
        strings_blob = "https://docs-portal-example.test/help\nnotes_sync_ready\n"
    else:
        filename = "demo-wallet-updater.apk"
        manifest = {
            "package_name": "com.demo.wallet.criticalupdate",
            "app_name": "Wallet Critical Security Update",
            "version_name": "3.0.2-demo",
            "version_code": "302",
            "min_sdk": "24",
            "target_sdk": "33",
            "permissions": [
                "android.permission.INTERNET",
                "android.permission.READ_SMS",
                "android.permission.RECEIVE_SMS",
                "android.permission.BIND_ACCESSIBILITY_SERVICE",
                "android.permission.SYSTEM_ALERT_WINDOW",
            ],
            "activities": ["com.demo.wallet.MainActivity", "com.demo.wallet.OverlayPromptActivity"],
            "services": ["com.demo.wallet.AccessibilityMonitorService"],
            "receivers": ["com.demo.wallet.SmsForwardReceiver"],
            "signing_certificate": "CERT-DEMO-001-SHA256-9F8A2C",
            "cert_subject": "CN=Demo Dev Updater",
        }
        strings_blob = (
            "https://update-securebank.test/api/v2/sync\n"
            "198.51.100.42\n"
            "AccessibilityEvent\n"
            "SmsManager\n"
            "overlay_prompt_flag\n"
        )

    with zipfile.ZipFile(buf, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("aegix-manifest.json", json.dumps(manifest, indent=2))
        zf.writestr("assets/config.txt", strings_blob)
        zf.writestr("META-INF/MANIFEST.MF", "Manifest-Version: 1.0\nCreated-By: AEGIX-Demo-Generator\n")
    return filename, buf.getvalue()


def create_queued_apk_record(filename: str, data: bytes, is_demo: bool = False) -> InvestigationRecord:
    settings = get_settings()
    clean_name = validate_apk_upload(filename, data, max_size_mb=settings.aegix_max_apk_size_mb)
    sha256 = compute_sha256(data)
    case_id = next_case_id()
    now = _utc_now()

    record = InvestigationRecord(
        case_id=case_id,
        sample_type=SampleType.APK,
        sample_name=clean_name,
        sha256=sha256,
        created_at=now,
        updated_at=now,
        status=AnalysisStatus.QUEUED,
        progress_percent=10,
        progress_stage="Queued for static APK inspection",
        classification=RiskClassification.INCONCLUSIVE,
        confidence_score=0.0,
        memory_status=MemoryStatus.PENDING,
        is_demo=is_demo,
    )
    save_investigation(record)
    return record


def process_apk_investigation_job(case_id: str, filename: str, data: bytes, is_demo: bool = False) -> None:
    """Background worker executing static APK analysis, Hindsight recall/reflect/retain, and report assembly."""
    record = get_investigation(case_id)
    if not record:
        return

    try:
        record.status = AnalysisStatus.PROCESSING
        record.progress_percent = 30
        record.progress_stage = "Running non-executing static APK analysis (Androguard)"
        record.updated_at = _utc_now()
        save_investigation(record)

        apk_meta, indicators, classification, confidence = analyze_apk_bytes(filename, data)
        record.apk_metadata = apk_meta
        record.indicators = indicators
        record.classification = classification
        record.confidence_score = confidence
        if apk_meta.network_indicators:
            record.domain = apk_meta.network_indicators[0]

        record.progress_percent = 60
        record.progress_stage = "Recalling historical intelligence from Hindsight"
        record.updated_at = _utc_now()
        save_investigation(record)

        query_terms = [
            apk_meta.package_name or filename,
            *apk_meta.network_indicators[:4],
            *(c.get("fingerprint_sha256", "") for c in apk_meta.signing_certificates[:2]),
        ]
        recall_query = " ".join(t for t in query_terms if t)
        recalled_memories, _ = hindsight_service.recall_memories(
            query=recall_query, limit=6, case_id=case_id
        )

        historical_matches = correlate_with_history(record)
        record.historical_matches = historical_matches
        record.historical_match_count = len(historical_matches)

        record.progress_percent = 80
        record.progress_stage = "Synthesizing Hindsight reflection & AI reasoning"
        record.updated_at = _utc_now()
        save_investigation(record)

        reflect_query = (
            f"Evaluate similarities, historical indicator overlap, and remaining uncertainty for APK "
            f"{apk_meta.package_name or filename} with indicators: {', '.join(i.value for i in indicators[:6])}"
        )
        reflect_result, _ = hindsight_service.reflect_on_context(
            query=reflect_query, case_id=case_id
        )

        explanation, sim_diff, limitations, actions, ai_engine = generate_contextual_reasoning(
            case_id=case_id,
            sample_type=SampleType.APK,
            sample_name=record.sample_name,
            classification=classification,
            indicators=indicators,
            historical_matches=historical_matches,
            hindsight_memories=recalled_memories,
            reflect_summary=reflect_result.get("text", ""),
        )

        record.report = build_structured_report(
            case_id=case_id,
            sample_type=SampleType.APK,
            sample_name=record.sample_name,
            classification=classification,
            confidence_score=confidence,
            indicators=indicators,
            historical_matches=historical_matches,
            hindsight_memories=recalled_memories,
            ai_explanation=explanation,
            ai_engine=ai_engine,
            similarities_and_differences=sim_diff,
            limitations=limitations,
            recommended_actions=actions,
            apk_metadata=apk_meta,
            is_demo=is_demo,
        )

        record.progress_percent = 95
        record.progress_stage = "Retaining normalized findings into Hindsight memory"
        record.updated_at = _utc_now()
        save_investigation(record)

        mem_status, _ = hindsight_service.retain_investigation(record)
        record.memory_status = mem_status
        record.status = AnalysisStatus.COMPLETED
        record.progress_percent = 100
        record.progress_stage = "Completed"
        record.updated_at = _utc_now()
        save_investigation(record)
    except Exception as exc:
        record.status = AnalysisStatus.FAILED
        record.progress_stage = "Failed"
        record.error_message = f"{type(exc).__name__}: {str(exc)}"
        record.updated_at = _utc_now()
        save_investigation(record)


def run_url_investigation(
    raw_url: str,
    perform_network_checks: bool = False,
    analyst_note: Optional[str] = None,
) -> InvestigationRecord:
    """Execute SSRF-guarded URL analysis, Hindsight recall/reflect/retain, and persist case."""
    url_meta, indicators, classification, confidence = analyze_url_target(
        raw_url, perform_network_checks=perform_network_checks
    )
    case_id = next_case_id()
    now = _utc_now()
    is_demo_target = url_meta.domain.endswith(".test")

    record = InvestigationRecord(
        case_id=case_id,
        sample_type=SampleType.WEBSITE,
        sample_name=url_meta.normalized_url,
        domain=url_meta.domain,
        created_at=now,
        updated_at=now,
        status=AnalysisStatus.PROCESSING,
        progress_percent=50,
        progress_stage="Recalling Hindsight intelligence",
        classification=classification,
        confidence_score=confidence,
        memory_status=MemoryStatus.PENDING,
        is_demo=is_demo_target,
        indicators=indicators,
        url_metadata=url_meta,
        analyst_feedback=analyst_note,
    )

    recall_query = f"{url_meta.domain} {url_meta.resolved_ip or ''} {' '.join(url_meta.brand_impersonation_signals)}"
    recalled_memories, _ = hindsight_service.recall_memories(
        query=recall_query.strip(), limit=6, case_id=case_id
    )

    historical_matches = correlate_with_history(record)
    record.historical_matches = historical_matches
    record.historical_match_count = len(historical_matches)

    # Elevate suspicious/high-risk note if directly matched to high-risk historical case
    if historical_matches and any(m.classification == RiskClassification.HIGH_RISK for m in historical_matches):
        if classification == RiskClassification.BENIGN_INDICATORS:
            classification = RiskClassification.SUSPICIOUS
            confidence = max(confidence, 0.72)
            record.classification = classification
            record.confidence_score = confidence
        record.indicators.append(
            IndicatorItem(
                type="historical_link",
                value=f"Linked to {historical_matches[0].case_id}",
                severity="high",
                description=historical_matches[0].relationship_summary,
                provenance=EvidenceProvenance.HISTORICAL,
            )
        )

    reflect_query = (
        f"Assess contextual relationship between URL {url_meta.normalized_url} "
        f"and historical threat investigations."
    )
    reflect_result, _ = hindsight_service.reflect_on_context(query=reflect_query, case_id=case_id)

    explanation, sim_diff, limitations, actions, ai_engine = generate_contextual_reasoning(
        case_id=case_id,
        sample_type=SampleType.WEBSITE,
        sample_name=url_meta.normalized_url,
        classification=classification,
        indicators=record.indicators,
        historical_matches=historical_matches,
        hindsight_memories=recalled_memories,
        reflect_summary=reflect_result.get("text", ""),
    )

    record.report = build_structured_report(
        case_id=case_id,
        sample_type=SampleType.WEBSITE,
        sample_name=url_meta.normalized_url,
        classification=classification,
        confidence_score=confidence,
        indicators=record.indicators,
        historical_matches=historical_matches,
        hindsight_memories=recalled_memories,
        ai_explanation=explanation,
        ai_engine=ai_engine,
        similarities_and_differences=sim_diff,
        limitations=limitations,
        recommended_actions=actions,
        url_metadata=url_meta,
        is_demo=is_demo_target,
    )

    save_investigation(record)
    mem_status, _ = hindsight_service.retain_investigation(record, analyst_feedback=analyst_note)
    record.memory_status = mem_status
    record.status = AnalysisStatus.COMPLETED
    record.progress_percent = 100
    record.progress_stage = "Completed"
    record.updated_at = _utc_now()
    save_investigation(record)
    return record


def build_dashboard_summary() -> DashboardSummaryResponse:
    """Compute dashboard summary & chart data strictly from persisted records."""
    cases = list_investigations(include_demo=True)
    ops = list_hindsight_operations(limit=200)
    settings = get_settings()

    has_demo = any(c.is_demo for c in cases)
    all_demo = bool(cases) and all(c.is_demo for c in cases)
    if settings.hindsight_configured and not all_demo:
        mode = "live"
    elif cases and not all_demo:
        mode = "hybrid"
    else:
        mode = "demo"

    apk_count = sum(1 for c in cases if c.sample_type == SampleType.APK)
    web_count = sum(1 for c in cases if c.sample_type == SampleType.WEBSITE)
    suspicious_count = sum(
        1 for c in cases if c.classification in {RiskClassification.SUSPICIOUS, RiskClassification.HIGH_RISK}
    )
    high_risk_count = sum(1 for c in cases if c.classification == RiskClassification.HIGH_RISK)
    hist_rels = sum(c.historical_match_count for c in cases)
    retained_count = sum(
        1 for c in cases if c.memory_status in {MemoryStatus.RETAINED, MemoryStatus.DEMO_RETAINED}
    )

    # Activity over time grouped by date (YYYY-MM-DD)
    by_date: Dict[str, Dict[str, int]] = defaultdict(lambda: {"apk": 0, "website": 0, "total": 0})
    rel_by_date: Dict[str, Dict[str, int]] = defaultdict(lambda: {"matches": 0, "memory_ops": 0})
    for c in cases:
        day = c.created_at[:10]
        by_date[day]["total"] += 1
        by_date[day][c.sample_type.value] += 1
        rel_by_date[day]["matches"] += c.historical_match_count

    for op in ops:
        day = op.timestamp[:10]
        rel_by_date[day]["memory_ops"] += 1

    activity_over_time = [
        {"date": d, "total": vals["total"], "apk": vals["apk"], "website": vals["website"]}
        for d, vals in sorted(by_date.items())
    ]

    sample_type_breakdown = [
        {"name": "Android APK", "count": apk_count},
        {"name": "Website / URL", "count": web_count},
    ]

    risk_counts = Counter(c.classification.value for c in cases)
    risk_distribution = [
        {"name": "High Risk", "key": "high_risk", "value": risk_counts.get("high_risk", 0)},
        {"name": "Suspicious", "key": "suspicious", "value": risk_counts.get("suspicious", 0)},
        {"name": "Benign Indicators", "key": "benign_indicators", "value": risk_counts.get("benign_indicators", 0)},
        {"name": "Inconclusive", "key": "inconclusive", "value": risk_counts.get("inconclusive", 0)},
    ]

    relationship_activity = [
        {"date": d, "matches": vals["matches"], "memory_ops": vals["memory_ops"]}
        for d, vals in sorted(rel_by_date.items())
    ]

    return DashboardSummaryResponse(
        mode=mode,
        has_demo_records=has_demo,
        total_investigations=len(cases),
        apk_analyses=apk_count,
        website_analyses=web_count,
        suspicious_findings=suspicious_count,
        high_risk_findings=high_risk_count,
        historical_relationships=hist_rels,
        memory_records=retained_count,
        activity_over_time=activity_over_time,
        sample_type_breakdown=sample_type_breakdown,
        risk_distribution=risk_distribution,
        relationship_activity=relationship_activity,
        recent_investigations=cases[:10],
    )
