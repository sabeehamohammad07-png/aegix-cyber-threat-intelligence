"""Pydantic schemas for AEGIX Threat Intelligence API."""

from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class SampleType(str, Enum):
    APK = "apk"
    WEBSITE = "website"


class RiskClassification(str, Enum):
    BENIGN_INDICATORS = "benign_indicators"
    SUSPICIOUS = "suspicious"
    HIGH_RISK = "high_risk"
    INCONCLUSIVE = "inconclusive"


class AnalysisStatus(str, Enum):
    QUEUED = "queued"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"


class MemoryStatus(str, Enum):
    RETAINED = "retained"
    DEMO_RETAINED = "demo_retained"
    PENDING = "pending"
    UNAVAILABLE = "unavailable"


class EvidenceProvenance(str, Enum):
    OBSERVED = "directly_observed"
    HISTORICAL = "historical_observation"
    AI_INTERPRETATION = "ai_interpretation"
    UNVERIFIED_HYPOTHESIS = "unverified_hypothesis"


class IndicatorItem(BaseModel):
    type: str = Field(..., description="Indicator category (domain, url, ip, permission, cert, pattern, string)")
    value: str = Field(..., description="Extracted indicator value")
    severity: str = Field(default="info", description="info | low | medium | high")
    description: str = Field(default="")
    provenance: EvidenceProvenance = Field(default=EvidenceProvenance.OBSERVED)


class PermissionAnalysisItem(BaseModel):
    name: str
    short_name: str
    category: str
    risk_level: str  # normal | elevated | sensitive | critical_combination
    rationale: str


class ApkTechnicalMetadata(BaseModel):
    file_name: str
    file_size_bytes: int
    sha256: str
    package_name: Optional[str] = None
    app_name: Optional[str] = None
    version_name: Optional[str] = None
    version_code: Optional[str] = None
    min_sdk: Optional[str] = None
    target_sdk: Optional[str] = None
    permissions: List[str] = Field(default_factory=list)
    permission_analysis: List[PermissionAnalysisItem] = Field(default_factory=list)
    activities: List[str] = Field(default_factory=list)
    services: List[str] = Field(default_factory=list)
    receivers: List[str] = Field(default_factory=list)
    signing_certificates: List[Dict[str, str]] = Field(default_factory=list)
    embedded_urls: List[str] = Field(default_factory=list)
    network_indicators: List[str] = Field(default_factory=list)
    suspicious_strings: List[str] = Field(default_factory=list)
    code_patterns: List[str] = Field(default_factory=list)
    analyzer_engine: str = "androguard"
    manifest_summary: Dict[str, Any] = Field(default_factory=dict)


class UrlTechnicalMetadata(BaseModel):
    submitted_url: str
    normalized_url: str
    scheme: str
    domain: str
    subdomain: Optional[str] = None
    tld: Optional[str] = None
    is_ip_based: bool = False
    is_punycode: bool = False
    has_misleading_chars: bool = False
    url_encoding_depth: int = 0
    brand_impersonation_signals: List[str] = Field(default_factory=list)
    suspicious_patterns: List[str] = Field(default_factory=list)
    resolved_ip: Optional[str] = None
    https_available: Optional[bool] = None
    tls_info: Dict[str, Any] = Field(default_factory=dict)
    redirect_chain: List[str] = Field(default_factory=list)
    external_resources: List[str] = Field(default_factory=list)
    inspection_mode: str = "static_url_analysis"
    ssrf_notes: List[str] = Field(default_factory=list)


class HistoricalMatch(BaseModel):
    case_id: str
    sample_name: str
    sample_type: SampleType
    classification: RiskClassification
    shared_indicators: List[str] = Field(default_factory=list)
    similarity_score: float = Field(ge=0.0, le=1.0)
    relationship_summary: str
    source: str = "hindsight"  # hindsight | local_correlation | demo_seed
    timestamp: str


class HindsightOperationRecord(BaseModel):
    id: str
    operation: str  # retain | recall | reflect
    bank_id: str
    case_id: Optional[str] = None
    status: str  # success | demo_simulated | error
    mode: str  # live_hindsight | demo_mode
    query_or_summary: str
    result_count: int = 0
    response_preview: str = ""
    latency_ms: int = 0
    timestamp: str


class StructuredReport(BaseModel):
    case_id: str
    is_demo: bool = False
    investigation_overview: str
    sample_information: Dict[str, Any]
    technical_findings: List[IndicatorItem]
    risk_classification: RiskClassification
    confidence_score: float = Field(ge=0.0, le=1.0)
    evidence_supporting_assessment: List[str]
    historical_intelligence: List[HistoricalMatch]
    retrieved_hindsight_memories: List[Dict[str, Any]]
    ai_contextual_explanation: str
    ai_engine: str  # groq | deterministic_evidence_engine
    similarities_and_differences: Dict[str, List[str]]
    confidence_and_limitations: List[str]
    recommended_defensive_actions: List[str]
    provenance_legend: Dict[str, str] = Field(
        default_factory=lambda: {
            "directly_observed": "Directly extracted from uploaded APK bytes or submitted URL syntax/metadata.",
            "historical_observation": "Retrieved from previously persisted investigations or Hindsight memory.",
            "ai_interpretation": "Contextual reasoning synthesized by Groq/analysis engine from observed & historical facts.",
            "unverified_hypothesis": "Analytic hypothesis requiring human analyst confirmation; not proof of attribution.",
        }
    )


class InvestigationRecord(BaseModel):
    case_id: str
    sample_type: SampleType
    sample_name: str
    sha256: Optional[str] = None
    domain: Optional[str] = None
    created_at: str
    updated_at: str
    status: AnalysisStatus
    progress_percent: int = 100
    progress_stage: str = "Completed"
    classification: RiskClassification
    confidence_score: float = 0.0
    memory_status: MemoryStatus = MemoryStatus.PENDING
    is_demo: bool = False
    historical_match_count: int = 0
    indicators: List[IndicatorItem] = Field(default_factory=list)
    apk_metadata: Optional[ApkTechnicalMetadata] = None
    url_metadata: Optional[UrlTechnicalMetadata] = None
    historical_matches: List[HistoricalMatch] = Field(default_factory=list)
    report: Optional[StructuredReport] = None
    analyst_feedback: Optional[str] = None
    confirmation_status: str = "unconfirmed"
    error_message: Optional[str] = None


class AnalyzeUrlRequest(BaseModel):
    url: str = Field(..., min_length=3, max_length=2048)
    perform_network_checks: bool = Field(
        default=False,
        description="When true, performs safe DNS/TLS header checks subject to strict SSRF protection.",
    )
    analyst_note: Optional[str] = Field(default=None, max_length=1000)


class AnalyzeAcceptedResponse(BaseModel):
    case_id: str
    status: AnalysisStatus
    progress_percent: int
    progress_stage: str
    message: str


class MemoryRetainRequest(BaseModel):
    case_id: str
    analyst_feedback: Optional[str] = None
    confirmation_status: str = "analyst_reviewed"


class MemoryRecallRequest(BaseModel):
    query: str = Field(..., min_length=2, max_length=1000)
    limit: int = Field(default=6, ge=1, le=20)
    types: Optional[List[str]] = None


class MemoryReflectRequest(BaseModel):
    query: str = Field(..., min_length=3, max_length=1500)


class MemoryStatusResponse(BaseModel):
    bank_id: str
    connected: bool
    mode: str  # live_hindsight | demo_mode | error
    base_url_configured: bool
    api_key_configured: bool
    groq_configured: bool
    total_retained_investigations: int
    total_operations: int
    last_error: Optional[str] = None
    checked_at: str


class DashboardSummaryResponse(BaseModel):
    mode: str  # demo | hybrid | live
    has_demo_records: bool
    total_investigations: int
    apk_analyses: int
    website_analyses: int
    suspicious_findings: int
    high_risk_findings: int
    historical_relationships: int
    memory_records: int
    activity_over_time: List[Dict[str, Any]]
    sample_type_breakdown: List[Dict[str, Any]]
    risk_distribution: List[Dict[str, Any]]
    relationship_activity: List[Dict[str, Any]]
    recent_investigations: List[InvestigationRecord]


class GraphNode(BaseModel):
    id: str
    type: str = "default"
    data: Dict[str, Any]
    position: Dict[str, float]


class GraphEdge(BaseModel):
    id: str
    source: str
    target: str
    label: str
    data: Dict[str, Any] = Field(default_factory=dict)


class ThreatIntelligenceResponse(BaseModel):
    nodes: List[GraphNode]
    edges: List[GraphEdge]
    correlations: List[Dict[str, Any]]
    shared_indicators: List[Dict[str, Any]]
    is_demo: bool


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
    database_ok: bool
    database_dialect: str
    androguard_available: bool
    hindsight_status: str
    groq_configured: bool
    demo_seed_enabled: bool
    timestamp: str
