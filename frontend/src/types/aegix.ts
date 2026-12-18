export type SampleType = "apk" | "website";

export type RiskClassification =
  | "benign_indicators"
  | "suspicious"
  | "high_risk"
  | "inconclusive";

export type AnalysisStatus = "queued" | "processing" | "completed" | "failed";

export type MemoryStatus = "retained" | "demo_retained" | "pending" | "unavailable";

export type EvidenceProvenance =
  | "directly_observed"
  | "historical_observation"
  | "ai_interpretation"
  | "unverified_hypothesis";

export interface IndicatorItem {
  type: string;
  value: string;
  severity: "info" | "low" | "medium" | "high" | string;
  description: string;
  provenance: EvidenceProvenance;
}

export interface PermissionAnalysisItem {
  name: string;
  short_name: string;
  category: string;
  risk_level: "normal" | "elevated" | "sensitive" | "critical_combination" | string;
  rationale: string;
}

export interface ApkTechnicalMetadata {
  file_name: string;
  file_size_bytes: number;
  sha256: string;
  package_name?: string | null;
  app_name?: string | null;
  version_name?: string | null;
  version_code?: string | null;
  min_sdk?: string | null;
  target_sdk?: string | null;
  permissions: string[];
  permission_analysis: PermissionAnalysisItem[];
  activities: string[];
  services: string[];
  receivers: string[];
  signing_certificates: Array<{ subject: string; fingerprint_sha256: string }>;
  embedded_urls: string[];
  network_indicators: string[];
  suspicious_strings: string[];
  code_patterns: string[];
  analyzer_engine: string;
  manifest_summary: Record<string, unknown>;
}

export interface UrlTechnicalMetadata {
  submitted_url: string;
  normalized_url: string;
  scheme: string;
  domain: string;
  subdomain?: string | null;
  tld?: string | null;
  is_ip_based: boolean;
  is_punycode: boolean;
  has_misleading_chars: boolean;
  url_encoding_depth: number;
  brand_impersonation_signals: string[];
  suspicious_patterns: string[];
  resolved_ip?: string | null;
  https_available?: boolean | null;
  tls_info: Record<string, unknown>;
  redirect_chain: string[];
  external_resources: string[];
  inspection_mode: string;
  ssrf_notes: string[];
}

export interface HistoricalMatch {
  case_id: string;
  sample_name: string;
  sample_type: SampleType;
  classification: RiskClassification;
  shared_indicators: string[];
  similarity_score: number;
  relationship_summary: string;
  source: string;
  timestamp: string;
}

export interface StructuredReport {
  case_id: string;
  is_demo: boolean;
  investigation_overview: string;
  sample_information: Record<string, unknown>;
  technical_findings: IndicatorItem[];
  risk_classification: RiskClassification;
  confidence_score: number;
  evidence_supporting_assessment: string[];
  historical_intelligence: HistoricalMatch[];
  retrieved_hindsight_memories: Array<Record<string, unknown>>;
  ai_contextual_explanation: string;
  ai_engine: string;
  similarities_and_differences: {
    similarities: string[];
    differences: string[];
  };
  confidence_and_limitations: string[];
  recommended_defensive_actions: string[];
  provenance_legend: Record<string, string>;
}

export interface InvestigationRecord {
  case_id: string;
  sample_type: SampleType;
  sample_name: string;
  sha256?: string | null;
  domain?: string | null;
  created_at: string;
  updated_at: string;
  status: AnalysisStatus;
  progress_percent: number;
  progress_stage: string;
  classification: RiskClassification;
  confidence_score: number;
  memory_status: MemoryStatus;
  is_demo: boolean;
  historical_match_count: number;
  indicators: IndicatorItem[];
  apk_metadata?: ApkTechnicalMetadata | null;
  url_metadata?: UrlTechnicalMetadata | null;
  historical_matches: HistoricalMatch[];
  report?: StructuredReport | null;
  analyst_feedback?: string | null;
  confirmation_status: string;
  error_message?: string | null;
}

export interface AnalyzeAcceptedResponse {
  case_id: string;
  status: AnalysisStatus;
  progress_percent: number;
  progress_stage: string;
  message: string;
}

export interface HindsightOperationRecord {
  id: string;
  operation: "retain" | "recall" | "reflect" | string;
  bank_id: string;
  case_id?: string | null;
  status: "success" | "demo_simulated" | "error" | string;
  mode: "live_hindsight" | "demo_mode" | string;
  query_or_summary: string;
  result_count: number;
  response_preview: string;
  latency_ms: number;
  timestamp: string;
}

export interface MemoryStatusResponse {
  bank_id: string;
  connected: boolean;
  mode: "live_hindsight" | "demo_mode" | "error" | string;
  base_url_configured: boolean;
  api_key_configured: boolean;
  groq_configured: boolean;
  total_retained_investigations: number;
  total_operations: number;
  last_error?: string | null;
  checked_at: string;
}

export interface DashboardSummaryResponse {
  mode: "demo" | "hybrid" | "live" | string;
  has_demo_records: boolean;
  total_investigations: number;
  apk_analyses: number;
  website_analyses: number;
  suspicious_findings: number;
  high_risk_findings: number;
  historical_relationships: number;
  memory_records: number;
  activity_over_time: Array<{ date: string; total: number; apk: number; website: number }>;
  sample_type_breakdown: Array<{ name: string; count: number }>;
  risk_distribution: Array<{ name: string; key: string; value: number }>;
  relationship_activity: Array<{ date: string; matches: number; memory_ops: number }>;
  recent_investigations: InvestigationRecord[];
}

export interface ThreatIntelligenceResponse {
  nodes: Array<{
    id: string;
    type: string;
    data: Record<string, unknown>;
    position: { x: number; y: number };
  }>;
  edges: Array<{
    id: string;
    source: string;
    target: string;
    label: string;
    data: Record<string, unknown>;
  }>;
  correlations: Array<{
    source_case: string;
    target_case: string;
    similarity_score: number;
    shared_indicators: string[];
    summary: string;
  }>;
  shared_indicators: Array<{
    type: string;
    value: string;
    case_ids: string[];
    count: number;
  }>;
  is_demo: boolean;
}

export interface HealthResponse {
  status: string;
  service: string;
  version: string;
  database_ok: boolean;
  database_dialect: string;
  androguard_available: boolean;
  hindsight_status: string;
  groq_configured: boolean;
  demo_seed_enabled: boolean;
  timestamp: string;
}

export interface ApiResult<T> {
  data: T;
  offlineDemoFallback: boolean;
  errorMessage?: string;
}
