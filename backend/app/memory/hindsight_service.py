"""Official Hindsight persistent memory integration (retain, recall, reflect) + transparent Demo fallback."""

from __future__ import annotations

import time
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple

from app.core.config import get_settings
from app.database.db import list_investigations, save_hindsight_operation
from app.models.schemas import (
    HindsightOperationRecord,
    InvestigationRecord,
    MemoryStatus,
    MemoryStatusResponse,
)

try:
    from hindsight_client import Hindsight
    HINDSIGHT_SDK_AVAILABLE = True
except Exception:
    Hindsight = None  # type: ignore[assignment]
    HINDSIGHT_SDK_AVAILABLE = False


def _utc_now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def _new_op_id() -> str:
    return f"hop-{uuid.uuid4().hex[:10]}"


class HindsightMemoryService:
    """Wraps official Hindsight Python SDK with explicit Demo fallback when unconfigured."""

    def __init__(self) -> None:
        self._bank_initialized = False
        self._last_error: Optional[str] = None

    def _get_client(self) -> Optional[Any]:
        settings = get_settings()
        if not settings.hindsight_configured or not HINDSIGHT_SDK_AVAILABLE or Hindsight is None:
            return None
        return Hindsight(
            base_url=settings.effective_hindsight_url,
            api_key=settings.hindsight_api_key.strip() or None,
            timeout=20.0,
            max_attempts=2,
        )

    def _ensure_bank(self, client: Any, bank_id: str) -> None:
        if self._bank_initialized:
            return
        try:
            client.create_bank(
                bank_id=bank_id,
                name="AEGIX Cyber Threat Intelligence",
                mission=(
                    "Store normalized technical indicators, APK static findings, URL observations, "
                    "and analyst conclusions across cybersecurity investigations without fabricating attribution."
                ),
                disposition_skepticism=4,
                disposition_literalism=5,
                disposition_empathy=2,
                enable_observations=True,
            )
            self._bank_initialized = True
        except Exception:
            # Bank may already exist; allow subsequent retain/recall/reflect calls to verify
            self._bank_initialized = True

    def check_status(self, total_ops: int, total_retained: int) -> MemoryStatusResponse:
        settings = get_settings()
        if not settings.hindsight_configured:
            return MemoryStatusResponse(
                bank_id=settings.hindsight_bank_id,
                connected=False,
                mode="demo_mode",
                base_url_configured=False,
                api_key_configured=bool(settings.hindsight_api_key.strip()),
                groq_configured=settings.groq_configured,
                total_retained_investigations=total_retained,
                total_operations=total_ops,
                last_error=None,
                checked_at=_utc_now(),
            )

        client = self._get_client()
        if client is None:
            return MemoryStatusResponse(
                bank_id=settings.hindsight_bank_id,
                connected=False,
                mode="error",
                base_url_configured=True,
                api_key_configured=bool(settings.hindsight_api_key.strip()),
                groq_configured=settings.groq_configured,
                total_retained_investigations=total_retained,
                total_operations=total_ops,
                last_error="hindsight-client SDK unavailable in runtime environment.",
                checked_at=_utc_now(),
            )

        try:
            client.get_version()
            self._ensure_bank(client, settings.hindsight_bank_id)
            self._last_error = None
            return MemoryStatusResponse(
                bank_id=settings.hindsight_bank_id,
                connected=True,
                mode="live_hindsight",
                base_url_configured=True,
                api_key_configured=bool(settings.hindsight_api_key.strip()),
                groq_configured=settings.groq_configured,
                total_retained_investigations=total_retained,
                total_operations=total_ops,
                last_error=None,
                checked_at=_utc_now(),
            )
        except Exception as exc:
            err = f"Hindsight connection failed: {type(exc).__name__}: {str(exc)[:180]}"
            self._last_error = err
            return MemoryStatusResponse(
                bank_id=settings.hindsight_bank_id,
                connected=False,
                mode="error",
                base_url_configured=True,
                api_key_configured=bool(settings.hindsight_api_key.strip()),
                groq_configured=settings.groq_configured,
                total_retained_investigations=total_retained,
                total_operations=total_ops,
                last_error=err,
                checked_at=_utc_now(),
            )
        finally:
            try:
                client.close()
            except Exception:
                pass

    def retain_investigation(
        self,
        record: InvestigationRecord,
        analyst_feedback: Optional[str] = None,
        confirmation_status: Optional[str] = None,
    ) -> Tuple[MemoryStatus, HindsightOperationRecord]:
        """Retain normalized technical evidence (never raw binaries or PII) into Hindsight."""
        settings = get_settings()
        bank_id = settings.hindsight_bank_id
        start = time.monotonic()

        ind_lines = [
            f"- [{ind.type}] {ind.value} (severity={ind.severity}, provenance={ind.provenance.value}): {ind.description}"
            for ind in record.indicators[:20]
        ]
        extra_apk = ""
        if record.apk_metadata:
            certs = ", ".join(c.get("fingerprint_sha256", "") for c in record.apk_metadata.signing_certificates)
            extra_apk = (
                f"\nPackage: {record.apk_metadata.package_name or 'unknown'}"
                f"\nSigning Certs: {certs or 'none'}"
                f"\nPermissions Count: {len(record.apk_metadata.permissions)}"
                f"\nCode Patterns: {'; '.join(record.apk_metadata.code_patterns) or 'none'}"
            )
        extra_url = ""
        if record.url_metadata:
            extra_url = (
                f"\nNormalized URL: {record.url_metadata.normalized_url}"
                f"\nDomain: {record.url_metadata.domain}"
                f"\nResolved IP: {record.url_metadata.resolved_ip or 'unresolved'}"
                f"\nBrand Signals: {'; '.join(record.url_metadata.brand_impersonation_signals) or 'none'}"
            )

        normalized_content = (
            f"AEGIX Investigation {record.case_id}\n"
            f"Sample Type: {record.sample_type.value}\n"
            f"Sample Name: {record.sample_name}\n"
            f"SHA-256: {record.sha256 or 'n/a'}\n"
            f"Domain: {record.domain or 'n/a'}\n"
            f"Assessment: {record.classification.value} (confidence={record.confidence_score:.2f})\n"
            f"Confirmation Status: {confirmation_status or record.confirmation_status}\n"
            f"Timestamp: {record.created_at}\n"
            f"Analyst Feedback: {analyst_feedback or record.analyst_feedback or 'none'}"
            f"{extra_apk}{extra_url}\n"
            f"Extracted Technical Indicators:\n" + ("\n".join(ind_lines) if ind_lines else "- none")
        )

        client = self._get_client()
        if client is None:
            latency = int((time.monotonic() - start) * 1000)
            op = HindsightOperationRecord(
                id=_new_op_id(),
                operation="retain",
                bank_id=bank_id,
                case_id=record.case_id,
                status="demo_simulated",
                mode="demo_mode",
                query_or_summary=f"[DEMO] Retain normalized evidence for {record.case_id} ({record.sample_name})",
                result_count=len(record.indicators),
                response_preview=(
                    f"Hindsight server not configured. Persisted normalized record locally in SQLite "
                    f"for demonstration recall ({len(record.indicators)} indicators)."
                ),
                latency_ms=latency,
                timestamp=_utc_now(),
            )
            save_hindsight_operation(op)
            return MemoryStatus.DEMO_RETAINED, op

        try:
            self._ensure_bank(client, bank_id)
            resp = client.retain(
                bank_id=bank_id,
                content=normalized_content,
                timestamp=record.created_at,
                context=f"aegix_investigation:{record.sample_type.value}",
                document_id=record.case_id,
                metadata={
                    "case_id": record.case_id,
                    "sample_type": record.sample_type.value,
                    "classification": record.classification.value,
                    "confirmation_status": confirmation_status or record.confirmation_status,
                },
                tags=[f"case:{record.case_id}", f"type:{record.sample_type.value}", f"risk:{record.classification.value}"],
            )
            latency = int((time.monotonic() - start) * 1000)
            items_count = getattr(resp, "items_count", 1) or 1
            op = HindsightOperationRecord(
                id=_new_op_id(),
                operation="retain",
                bank_id=bank_id,
                case_id=record.case_id,
                status="success",
                mode="live_hindsight",
                query_or_summary=f"Retained {record.case_id} ({record.sample_name}) into bank '{bank_id}'",
                result_count=int(items_count),
                response_preview=f"Hindsight retained document_id={record.case_id} (items_count={items_count}).",
                latency_ms=latency,
                timestamp=_utc_now(),
            )
            save_hindsight_operation(op)
            return MemoryStatus.RETAINED, op
        except Exception as exc:
            latency = int((time.monotonic() - start) * 1000)
            err = f"{type(exc).__name__}: {str(exc)[:180]}"
            self._last_error = err
            op = HindsightOperationRecord(
                id=_new_op_id(),
                operation="retain",
                bank_id=bank_id,
                case_id=record.case_id,
                status="error",
                mode="live_hindsight",
                query_or_summary=f"Retain failed for {record.case_id}",
                result_count=0,
                response_preview=err,
                latency_ms=latency,
                timestamp=_utc_now(),
            )
            save_hindsight_operation(op)
            return MemoryStatus.UNAVAILABLE, op
        finally:
            try:
                client.close()
            except Exception:
                pass

    def recall_memories(
        self,
        query: str,
        limit: int = 6,
        types: Optional[List[str]] = None,
        case_id: Optional[str] = None,
    ) -> Tuple[List[Dict[str, Any]], HindsightOperationRecord]:
        """Recall relevant historical observations from Hindsight (or transparent demo search)."""
        settings = get_settings()
        bank_id = settings.hindsight_bank_id
        start = time.monotonic()

        client = self._get_client()
        if client is None:
            # Transparent Demo Recall across SQLite persisted investigations
            tokens = [t.lower() for t in query.replace(",", " ").split() if len(t) >= 3]
            matches: List[Dict[str, Any]] = []
            for inv in list_investigations(include_demo=True):
                if case_id and inv.case_id == case_id:
                    continue
                haystack = " ".join(
                    [
                        inv.case_id,
                        inv.sample_name,
                        inv.domain or "",
                        inv.sha256 or "",
                        " ".join(i.value for i in inv.indicators),
                    ]
                ).lower()
                overlap = [t for t in tokens if t in haystack]
                if overlap:
                    matches.append(
                        {
                            "id": f"demo-mem-{inv.case_id}",
                            "source_case": inv.case_id,
                            "memory_type": "demo_local_fact",
                            "text": (
                                f"[DEMO RECALL] {inv.case_id} ({inv.sample_name}, {inv.classification.value}) "
                                f"matched tokens: {', '.join(sorted(set(overlap))[:6])}"
                            ),
                            "sample_type": inv.sample_type.value,
                            "classification": inv.classification.value,
                            "score": round(min(0.95, 0.4 + 0.12 * len(set(overlap))), 2),
                            "timestamp": inv.created_at,
                        }
                    )
            matches = sorted(matches, key=lambda m: m["score"], reverse=True)[:limit]
            latency = int((time.monotonic() - start) * 1000)
            op = HindsightOperationRecord(
                id=_new_op_id(),
                operation="recall",
                bank_id=bank_id,
                case_id=case_id,
                status="demo_simulated",
                mode="demo_mode",
                query_or_summary=query,
                result_count=len(matches),
                response_preview=(
                    f"[DEMO] Matched {len(matches)} historical record(s) from local SQLite store."
                    if matches
                    else "[DEMO] No prior matching historical records found."
                ),
                latency_ms=latency,
                timestamp=_utc_now(),
            )
            save_hindsight_operation(op)
            return matches, op

        try:
            self._ensure_bank(client, bank_id)
            resp = client.recall(
                bank_id=bank_id,
                query=query,
                types=types,
                budget="mid",
                include_entities=True,
            )
            raw_results = list(getattr(resp, "results", []) or [])[:limit]
            formatted: List[Dict[str, Any]] = []
            for item in raw_results:
                meta = getattr(item, "metadata", None) or {}
                formatted.append(
                    {
                        "id": str(getattr(item, "id", "")),
                        "source_case": meta.get("case_id") or getattr(item, "document_id", None) or "hindsight_memory",
                        "memory_type": getattr(item, "type", "world_fact"),
                        "text": getattr(item, "text", ""),
                        "context": getattr(item, "context", None),
                        "entities": getattr(item, "entities", None),
                        "timestamp": str(getattr(item, "mentioned_at", "") or ""),
                    }
                )
            latency = int((time.monotonic() - start) * 1000)
            op = HindsightOperationRecord(
                id=_new_op_id(),
                operation="recall",
                bank_id=bank_id,
                case_id=case_id,
                status="success",
                mode="live_hindsight",
                query_or_summary=query,
                result_count=len(formatted),
                response_preview=formatted[0]["text"][:180] if formatted else "No matching memories returned.",
                latency_ms=latency,
                timestamp=_utc_now(),
            )
            save_hindsight_operation(op)
            return formatted, op
        except Exception as exc:
            latency = int((time.monotonic() - start) * 1000)
            err = f"{type(exc).__name__}: {str(exc)[:180]}"
            self._last_error = err
            op = HindsightOperationRecord(
                id=_new_op_id(),
                operation="recall",
                bank_id=bank_id,
                case_id=case_id,
                status="error",
                mode="live_hindsight",
                query_or_summary=query,
                result_count=0,
                response_preview=err,
                latency_ms=latency,
                timestamp=_utc_now(),
            )
            save_hindsight_operation(op)
            return [], op
        finally:
            try:
                client.close()
            except Exception:
                pass

    def reflect_on_context(
        self,
        query: str,
        context: Optional[str] = None,
        case_id: Optional[str] = None,
    ) -> Tuple[Dict[str, Any], HindsightOperationRecord]:
        """Synthesize reasoning over retained Hindsight memories using reflect()."""
        settings = get_settings()
        bank_id = settings.hindsight_bank_id
        start = time.monotonic()

        client = self._get_client()
        if client is None:
            recalled, _ = self.recall_memories(query=query, limit=4, case_id=case_id)
            if recalled:
                summary_text = (
                    f"[DEMO REFLECT — Hindsight Server Not Configured] Based on {len(recalled)} locally persisted "
                    f"investigation(s) ({', '.join(r['source_case'] for r in recalled)}), recurring technical indicators "
                    f"suggest potential overlap that should be verified by an analyst. No unverified actor attribution is claimed."
                )
            else:
                summary_text = (
                    "[DEMO REFLECT — Hindsight Server Not Configured] No overlapping historical investigations were found "
                    "in local storage for this query. Current findings stand on direct observation alone."
                )
            latency = int((time.monotonic() - start) * 1000)
            op = HindsightOperationRecord(
                id=_new_op_id(),
                operation="reflect",
                bank_id=bank_id,
                case_id=case_id,
                status="demo_simulated",
                mode="demo_mode",
                query_or_summary=query,
                result_count=len(recalled),
                response_preview=summary_text[:180],
                latency_ms=latency,
                timestamp=_utc_now(),
            )
            save_hindsight_operation(op)
            return {"text": summary_text, "based_on": recalled, "mode": "demo_mode"}, op

        try:
            self._ensure_bank(client, bank_id)
            resp = client.reflect(
                bank_id=bank_id,
                query=query,
                context=context,
                budget="low",
                include_facts=True,
            )
            text_out = getattr(resp, "text", "") or ""
            based_on = getattr(resp, "based_on", None) or []
            facts = []
            for f in based_on:
                facts.append(
                    {
                        "id": str(getattr(f, "id", "")),
                        "text": getattr(f, "text", ""),
                        "type": getattr(f, "type", "fact"),
                    }
                )
            latency = int((time.monotonic() - start) * 1000)
            op = HindsightOperationRecord(
                id=_new_op_id(),
                operation="reflect",
                bank_id=bank_id,
                case_id=case_id,
                status="success",
                mode="live_hindsight",
                query_or_summary=query,
                result_count=len(facts),
                response_preview=text_out[:180] or "Reflect completed.",
                latency_ms=latency,
                timestamp=_utc_now(),
            )
            save_hindsight_operation(op)
            return {"text": text_out, "based_on": facts, "mode": "live_hindsight"}, op
        except Exception as exc:
            latency = int((time.monotonic() - start) * 1000)
            err = f"{type(exc).__name__}: {str(exc)[:180]}"
            self._last_error = err
            op = HindsightOperationRecord(
                id=_new_op_id(),
                operation="reflect",
                bank_id=bank_id,
                case_id=case_id,
                status="error",
                mode="live_hindsight",
                query_or_summary=query,
                result_count=0,
                response_preview=err,
                latency_ms=latency,
                timestamp=_utc_now(),
            )
            save_hindsight_operation(op)
            return {"text": f"Hindsight reflect failed: {err}", "based_on": [], "mode": "error"}, op
        finally:
            try:
                client.close()
            except Exception:
                pass


hindsight_service = HindsightMemoryService()
