"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, ExternalLink, RefreshCw, Server, ShieldAlert } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { SurfaceCard } from "@/components/ui/Badges";
import { fetchHealth, getApiBaseUrl, reseedDemoDataset } from "@/services/api";
import type { HealthResponse } from "@/types/aegix";

export default function SettingsPage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [offlineFallback, setOfflineFallback] = useState(false);
  const [apiUrl, setApiUrl] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadHealth = async () => {
    setApiUrl(getApiBaseUrl());
    const res = await fetchHealth();
    setHealth(res.data);
    setOfflineFallback(res.offlineDemoFallback);
  };

  useEffect(() => {
    loadHealth();
  }, []);

  const handleReseed = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const res = await reseedDemoDataset();
      setMsg(res.message);
      await loadHealth();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Failed to restore demo dataset.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell
      title="Workspace Settings & Diagnostics"
      subtitle="Inspect backend connectivity, Androguard engine status, Hindsight bank status, and Groq configuration."
    >
      <div className="space-y-6">
        <SurfaceCard className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Server className="h-5 w-5 text-[#25C9E8]" />
              <h2 className="text-base font-semibold text-[#F5F7FC]">Backend Connection Status</h2>
            </div>
            <button
              type="button"
              onClick={loadHealth}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E2D45] bg-[#0D1525] px-3 py-1.5 text-xs font-medium text-[#F5F7FC] hover:border-[#3478F6]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Re-check Health
            </button>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 text-xs">
            <div className="rounded-lg border border-[#1E2D45] bg-[#0D1525] p-3.5">
              <div className="text-[#9AA9BF]">Configured API Base URL</div>
              <div className="mt-1 font-mono text-[#25C9E8] break-all">
                {apiUrl || "Unconfigured (set NEXT_PUBLIC_API_BASE_URL)"}
              </div>
            </div>

            <div className="rounded-lg border border-[#1E2D45] bg-[#0D1525] p-3.5">
              <div className="text-[#9AA9BF]">FastAPI Backend</div>
              <div className="mt-1 flex items-center gap-1.5 font-semibold">
                {!offlineFallback && health?.database_ok ? (
                  <span className="inline-flex items-center gap-1.5 text-[#20C997]">
                    <CheckCircle2 className="h-4 w-4" /> Connected ({health.database_dialect})
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-[#F4B942]">
                    <ShieldAlert className="h-4 w-4" /> Offline Demo Mode
                  </span>
                )}
              </div>
            </div>

            <div className="rounded-lg border border-[#1E2D45] bg-[#0D1525] p-3.5">
              <div className="text-[#9AA9BF]">Androguard Static Engine</div>
              <div className="mt-1 font-semibold text-[#F5F7FC]">
                {health?.androguard_available ? "Available" : "Unavailable / Offline"}
              </div>
            </div>

            <div className="rounded-lg border border-[#1E2D45] bg-[#0D1525] p-3.5">
              <div className="text-[#9AA9BF]">Hindsight Memory Mode</div>
              <div className="mt-1 font-mono text-[#25C9E8]">
                {health?.hindsight_status || "demo_mode"}
              </div>
            </div>

            <div className="rounded-lg border border-[#1E2D45] bg-[#0D1525] p-3.5">
              <div className="text-[#9AA9BF]">Groq LLM Reasoning</div>
              <div className="mt-1 font-semibold text-[#F5F7FC]">
                {health?.groq_configured ? "Configured (Server-side)" : "Deterministic Fallback"}
              </div>
            </div>

            <div className="rounded-lg border border-[#1E2D45] bg-[#0D1525] p-3.5">
              <div className="text-[#9AA9BF]">OpenAPI Swagger Docs</div>
              <div className="mt-1">
                {apiUrl ? (
                  <a
                    href={`${apiUrl}/api/docs`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-[#25C9E8] hover:underline"
                  >
                    Open /api/docs <ExternalLink className="h-3 w-3" />
                  </a>
                ) : (
                  <span className="text-[#9AA9BF]">Backend URL required</span>
                )}
              </div>
            </div>
          </div>
        </SurfaceCard>

        <SurfaceCard className="p-6">
          <h2 className="text-base font-semibold text-[#F5F7FC]">Demonstration Dataset Controls</h2>
          <p className="mt-1 text-xs text-[#9AA9BF]">
            Restore the baseline synthetic 4-case demonstration dataset (uses RFC 2606 <code>.test</code> domains
            and RFC 5737 test IP addresses). Does not affect real uploaded cases unless reset manually.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={busy || offlineFallback}
              onClick={handleReseed}
              className="rounded-lg border border-[#3478F6] bg-[#3478F6]/15 px-4 py-2 text-xs font-semibold text-[#F5F7FC] hover:bg-[#3478F6]/25 disabled:opacity-50"
            >
              {busy ? "Restoring..." : "Restore Baseline Demo Dataset"}
            </button>
            {msg && <span className="text-xs text-[#20C997]">{msg}</span>}
          </div>
        </SurfaceCard>
      </div>
    </AppShell>
  );
}
