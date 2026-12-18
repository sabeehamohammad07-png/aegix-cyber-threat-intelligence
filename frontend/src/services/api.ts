import {
  DEMO_DASHBOARD,
  DEMO_GRAPH,
  DEMO_INVESTIGATIONS,
  DEMO_MEMORY_OPS,
  DEMO_MEMORY_STATUS,
} from "@/lib/demo-fallback";
import type {
  AnalyzeAcceptedResponse,
  ApiResult,
  DashboardSummaryResponse,
  HealthResponse,
  HindsightOperationRecord,
  InvestigationRecord,
  MemoryStatusResponse,
  StructuredReport,
  ThreatIntelligenceResponse,
} from "@/types/aegix";

/**
 * Resolve configured backend base URL without baking localhost into production builds.
 * In local browser development (localhost/127.0.0.1), falls back to http://127.0.0.1:8000 if unset.
 */
export function getApiBaseUrl(): string {
  const configured = (process.env.NEXT_PUBLIC_API_BASE_URL || "").trim().replace(/\/+$/, "");
  if (configured) return configured;

  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1") {
      return "http://127.0.0.1:8000";
    }
  }
  return "";
}

async function fetchJson<T>(
  path: string,
  options?: RequestInit,
  fallback?: T
): Promise<ApiResult<T>> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    if (fallback !== undefined) {
      return {
        data: fallback,
        offlineDemoFallback: true,
        errorMessage: "NEXT_PUBLIC_API_BASE_URL is not configured for this deployment.",
      };
    }
    throw new Error("Backend API base URL is not configured (NEXT_PUBLIC_API_BASE_URL).");
  }

  try {
    const resp = await fetch(`${baseUrl}${path}`, {
      ...options,
      cache: "no-store",
    });
    if (!resp.ok) {
      let detail = `HTTP ${resp.status}`;
      try {
        const errBody = await resp.json();
        if (errBody?.detail) detail = String(errBody.detail);
      } catch {
        // ignore JSON parse failure
      }
      throw new Error(detail);
    }
    const data = (await resp.json()) as T;
    return { data, offlineDemoFallback: false };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Backend request failed";
    if (fallback !== undefined) {
      return {
        data: fallback,
        offlineDemoFallback: true,
        errorMessage: msg,
      };
    }
    throw new Error(msg);
  }
}

export async function fetchHealth(): Promise<ApiResult<HealthResponse>> {
  return fetchJson<HealthResponse>("/api/health", undefined, {
    status: "offline_demo",
    service: "AEGIX Frontend (Backend Unreachable)",
    version: "1.0.0",
    database_ok: false,
    database_dialect: "none",
    androguard_available: false,
    hindsight_status: "demo_mode",
    groq_configured: false,
    demo_seed_enabled: true,
    timestamp: new Date().toISOString(),
  });
}

export async function fetchDashboardSummary(): Promise<ApiResult<DashboardSummaryResponse>> {
  return fetchJson<DashboardSummaryResponse>("/api/dashboard/summary", undefined, DEMO_DASHBOARD);
}

export async function fetchInvestigations(params?: {
  sample_type?: string;
  classification?: string;
  search?: string;
  date_from?: string;
  date_to?: string;
}): Promise<ApiResult<InvestigationRecord[]>> {
  const qs = new URLSearchParams();
  if (params?.sample_type && params.sample_type !== "all") qs.set("sample_type", params.sample_type);
  if (params?.classification && params.classification !== "all") qs.set("classification", params.classification);
  if (params?.search) qs.set("search", params.search);
  if (params?.date_from) qs.set("date_from", params.date_from);
  if (params?.date_to) qs.set("date_to", params.date_to);
  const queryStr = qs.toString() ? `?${qs.toString()}` : "";

  let filteredDemo = DEMO_INVESTIGATIONS;
  if (params?.sample_type && params.sample_type !== "all") {
    filteredDemo = filteredDemo.filter((d) => d.sample_type === params.sample_type);
  }
  if (params?.classification && params.classification !== "all") {
    filteredDemo = filteredDemo.filter((d) => d.classification === params.classification);
  }
  if (params?.search) {
    const q = params.search.toLowerCase();
    filteredDemo = filteredDemo.filter(
      (d) =>
        d.case_id.toLowerCase().includes(q) ||
        d.sample_name.toLowerCase().includes(q) ||
        (d.domain && d.domain.toLowerCase().includes(q))
    );
  }

  return fetchJson<InvestigationRecord[]>(`/api/investigations${queryStr}`, undefined, filteredDemo);
}

export async function fetchInvestigationById(caseId: string): Promise<ApiResult<InvestigationRecord>> {
  const demoMatch = DEMO_INVESTIGATIONS.find((c) => c.case_id === caseId);
  return fetchJson<InvestigationRecord>(`/api/investigations/${encodeURIComponent(caseId)}`, undefined, demoMatch);
}

export async function fetchReportById(caseId: string): Promise<ApiResult<StructuredReport>> {
  const demoMatch = DEMO_INVESTIGATIONS.find((c) => c.case_id === caseId)?.report ?? undefined;
  return fetchJson<StructuredReport>(`/api/reports/${encodeURIComponent(caseId)}`, undefined, demoMatch);
}

export async function submitApkAnalysis(payload: {
  file?: File;
  demoVariant?: "banking" | "clean";
}): Promise<AnalyzeAcceptedResponse> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new Error(
      "Cannot upload APK for Androguard static analysis because the FastAPI backend URL is not connected."
    );
  }
  const formData = new FormData();
  if (payload.file) {
    formData.append("file", payload.file);
  } else if (payload.demoVariant) {
    formData.append("demo_variant", payload.demoVariant);
  }
  const resp = await fetch(`${baseUrl}/api/analyze/apk`, {
    method: "POST",
    body: formData,
  });
  if (!resp.ok) {
    let detail = `APK upload failed (HTTP ${resp.status})`;
    try {
      const body = await resp.json();
      if (body?.detail) detail = String(body.detail);
    } catch {
      // ignore
    }
    throw new Error(detail);
  }
  return (await resp.json()) as AnalyzeAcceptedResponse;
}

export async function submitUrlAnalysis(payload: {
  url: string;
  perform_network_checks: boolean;
  analyst_note?: string;
}): Promise<InvestigationRecord> {
  const res = await fetchJson<InvestigationRecord>("/api/analyze/url", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function fetchThreatIntelligence(): Promise<ApiResult<ThreatIntelligenceResponse>> {
  return fetchJson<ThreatIntelligenceResponse>("/api/threat-intelligence", undefined, DEMO_GRAPH);
}

export async function fetchMemoryStatus(): Promise<ApiResult<MemoryStatusResponse>> {
  return fetchJson<MemoryStatusResponse>("/api/memory/status", undefined, DEMO_MEMORY_STATUS);
}

export async function fetchMemoryActivity(): Promise<ApiResult<HindsightOperationRecord[]>> {
  return fetchJson<HindsightOperationRecord[]>("/api/memory/activity", undefined, DEMO_MEMORY_OPS);
}

export async function runMemoryRetain(payload: {
  case_id: string;
  analyst_feedback?: string;
  confirmation_status?: string;
}): Promise<HindsightOperationRecord> {
  const res = await fetchJson<HindsightOperationRecord>("/api/memory/retain", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function runMemoryRecall(payload: {
  query: string;
  limit?: number;
}): Promise<{ operation: HindsightOperationRecord; results: Array<Record<string, unknown>> }> {
  const res = await fetchJson<{ operation: HindsightOperationRecord; results: Array<Record<string, unknown>> }>(
    "/api/memory/recall",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
  return res.data;
}

export async function runMemoryReflect(payload: {
  query: string;
}): Promise<{
  operation: HindsightOperationRecord;
  reflection: { text: string; based_on: Array<Record<string, unknown>>; mode: string };
}> {
  const res = await fetchJson<{
    operation: HindsightOperationRecord;
    reflection: { text: string; based_on: Array<Record<string, unknown>>; mode: string };
  }>("/api/memory/reflect", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function reseedDemoDataset(): Promise<{ status: string; message: string }> {
  const res = await fetchJson<{ status: string; message: string }>("/api/demo/reseed", {
    method: "POST",
  });
  return res.data;
}
