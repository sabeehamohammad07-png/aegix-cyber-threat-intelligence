"""Structured 11-section investigation report builder."""

from __future__ import annotations

from typing import Any, Dict, List, Optional

from app.models.schemas import (
    ApkTechnicalMetadata,
    HistoricalMatch,
    IndicatorItem,
    RiskClassification,
    SampleType,
    StructuredReport,
    UrlTechnicalMetadata,
)


def build_structured_report(
    case_id: str,
    sample_type: SampleType,
    sample_name: str,
    classification: RiskClassification,
    confidence_score: float,
    indicators: List[IndicatorItem],
    historical_matches: List[HistoricalMatch],
    hindsight_memories: List[Dict[str, Any]],
    ai_explanation: str,
    ai_engine: str,
    similarities_and_differences: Dict[str, List[str]],
    limitations: List[str],
    recommended_actions: List[str],
    apk_metadata: Optional[ApkTechnicalMetadata] = None,
    url_metadata: Optional[UrlTechnicalMetadata] = None,
    is_demo: bool = False,
) -> StructuredReport:
    if sample_type == SampleType.APK and apk_metadata is not None:
        sample_info: Dict[str, Any] = {
            "sample_type": "Android APK (Static Analysis)",
            "file_name": apk_metadata.file_name,
            "file_size_bytes": apk_metadata.file_size_bytes,
            "sha256": apk_metadata.sha256,
            "package_name": apk_metadata.package_name or "Unavailable",
            "app_name": apk_metadata.app_name or "Unavailable",
            "version": apk_metadata.version_name or "Unavailable",
            "permissions_count": len(apk_metadata.permissions),
            "analyzer_engine": apk_metadata.analyzer_engine,
        }
        overview = (
            f"Static non-executing analysis of Android APK '{apk_metadata.file_name}' "
            f"(SHA-256: {apk_metadata.sha256[:16]}...) classified as '{classification.value}' "
            f"with {len(indicators)} technical indicator(s) and {len(historical_matches)} historical match(es)."
        )
    elif url_metadata is not None:
        sample_info = {
            "sample_type": "Website / URL",
            "submitted_url": url_metadata.submitted_url,
            "normalized_url": url_metadata.normalized_url,
            "domain": url_metadata.domain,
            "scheme": url_metadata.scheme,
            "resolved_ip": url_metadata.resolved_ip or "Not resolved",
            "inspection_mode": url_metadata.inspection_mode,
        }
        overview = (
            f"SSRF-guarded inspection of '{url_metadata.normalized_url}' "
            f"classified as '{classification.value}' with {len(indicators)} technical indicator(s) "
            f"and {len(historical_matches)} historical match(es)."
        )
    else:
        sample_info = {"sample_type": sample_type.value, "sample_name": sample_name}
        overview = f"Investigation {case_id} for {sample_name}."

    evidence_supporting = [
        f"[{ind.provenance.value.upper()}] {ind.type}: {ind.value} — {ind.description}"
        for ind in indicators[:10]
    ]
    if not evidence_supporting:
        evidence_supporting = ["No high-risk static indicators were extracted; classification reflects bounded static coverage."]

    return StructuredReport(
        case_id=case_id,
        is_demo=is_demo,
        investigation_overview=overview,
        sample_information=sample_info,
        technical_findings=indicators,
        risk_classification=classification,
        confidence_score=confidence_score,
        evidence_supporting_assessment=evidence_supporting,
        historical_intelligence=historical_matches,
        retrieved_hindsight_memories=hindsight_memories,
        ai_contextual_explanation=ai_explanation,
        ai_engine=ai_engine,
        similarities_and_differences=similarities_and_differences,
        confidence_and_limitations=limitations,
        recommended_defensive_actions=recommended_actions,
    )
