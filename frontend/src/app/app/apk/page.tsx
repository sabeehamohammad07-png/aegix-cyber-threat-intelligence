"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileArchive,
  FileText,
  Loader2,
  ShieldCheck,
  Smartphone,
  Upload,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AppShell } from "@/components/AppShell";
import {
  DemoBanner,
  MemoryStatusBadge,
  ProvenanceBadge,
  RiskBadge,
  SurfaceCard,
} from "@/components/ui/Badges";
import { fetchInvestigationById, submitApkAnalysis } from "@/services/api";
import type { InvestigationRecord } from "@/types/aegix";

const PERM_COLORS: Record<string, string> = {
  normal: "#20C997",
  elevated: "#F4B942",
  sensitive: "#F4B942",
  critical_combination: "#F05252",
};

export default function ApkAnalysisPage() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [pollingCaseId, setPollingCaseId] = useState<string | null>(null);
  const [result, setResult] = useState<InvestigationRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileSelect = (file: File | null) => {
    setError(null);
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (!file.name.toLowerCase().endsWith(".apk")) {
      setError("Invalid file type: only .apk packages are allowed.");
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setError("File exceeds maximum allowed size of 25 MB.");
      return;
    }
    setSelectedFile(file);
  };

  const startPoll = useCallback((caseId: string) => {
    setPollingCaseId(caseId);
  }, []);

  useEffect(() => {
    if (!pollingCaseId) return;
    let active = true;
    const poll = async () => {
      try {
        const res = await fetchInvestigationById(pollingCaseId);
        if (!active) return;
        setResult(res.data);
        if (res.data.status === "completed" || res.data.status === "failed") {
          setPollingCaseId(null);
          setSubmitting(false);
          if (res.data.status === "failed" && res.data.error_message) {
            setError(res.data.error_message);
          }
        }
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to poll investigation status.");
        setPollingCaseId(null);
        setSubmitting(false);
      }
    };

    poll();
    const id = setInterval(poll, 750);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [pollingCaseId]);

  const handleAnalyze = async (demoVariant?: "banking" | "clean") => {
    setError(null);
    setResult(null);
    setSubmitting(true);
    try {
      const accepted = await submitApkAnalysis(
        demoVariant ? { demoVariant } : { file: selectedFile || undefined }
      );
      startPoll(accepted.case_id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "APK analysis submission failed.");
      setSubmitting(false);
    }
  };

  const permissionChartData = React.useMemo(() => {
    if (!result?.apk_metadata) return [];
    const counts: Record<string, number> = {
      normal: 0,
      elevated: 0,
      sensitive: 0,
      critical_combination: 0,
    };
    for (const p of result.apk_metadata.permission_analysis) {
      counts[p.risk_level] = (counts[p.risk_level] || 0) + 1;
    }
    return [
      { level: "Normal", key: "normal", count: counts.normal },
      { level: "Elevated", key: "elevated", count: counts.elevated },
      { level: "Sensitive", key: "sensitive", count: counts.sensitive },
      { level: "Critical Combo", key: "critical_combination", count: counts.critical_combination },
    ];
  }, [result]);

  return (
    <AppShell
      title="Android APK Static Analysis"
      subtitle="Non-executing static inspection powered by Androguard, normalized indicators, and Hindsight memory."
    >
      <div className="space-y-6">
        <DemoBanner
          title="SAFE STATIC ANALYSIS POLICY"
          message="Uploaded .apk archives are never installed or executed. Single permissions alone do not prove malice—AEGIX evaluates indicator combinations and historical overlap."
        />

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Upload Panel */}
          <SurfaceCard className="p-6 lg:col-span-5">
            <div className="flex items-center gap-2.5">
              <Smartphone className="h-5 w-5 text-[#3478F6]" />
              <h2 className="text-base font-semibold text-[#F5F7FC]">Submit APK Sample</h2>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                handleFileSelect(e.dataTransfer.files?.[0] || null);
              }}
              className={`mt-4 flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition ${
                dragActive
                  ? "border-[#25C9E8] bg-[#25C9E8]/10"
                  : "border-[#1E2D45] bg-[#0D1525] hover:border-[#3478F6]/60"
              }`}
            >
              <Upload className="h-8 w-8 text-[#3478F6]" />
              <p className="mt-3 text-sm font-medium text-[#F5F7FC]">
                Drag and drop an Android <code className="text-[#25C9E8]">.apk</code> file
              </p>
              <p className="mt-1 text-xs text-[#9AA9BF]">Maximum size: 25 MB · ZIP/APK header validated</p>

              <input
                ref={fileInputRef}
                type="file"
                accept=".apk"
                className="hidden"
                onChange={(e) => handleFileSelect(e.target.files?.[0] || null)}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-4 rounded-lg border border-[#1E2D45] bg-[#111C2E] px-4 py-2 text-xs font-semibold text-[#F5F7FC] hover:border-[#3478F6]"
              >
                Browse File
              </button>
            </div>

            {selectedFile && (
              <div className="mt-4 flex items-center justify-between rounded-lg border border-[#3478F6]/35 bg-[#0D1525] px-3.5 py-2.5 text-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileArchive className="h-4 w-4 shrink-0 text-[#25C9E8]" />
                  <div className="truncate">
                    <div className="truncate font-medium text-[#F5F7FC]">{selectedFile.name}</div>
                    <div className="font-mono text-[11px] text-[#9AA9BF]">
                      {(selectedFile.size / 1024).toFixed(1)} KB
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedFile(null)}
                  className="text-[#9AA9BF] hover:text-white"
                >
                  Clear
                </button>
              </div>
            )}

            {error && (
              <div className="mt-4 flex items-start gap-2 rounded-lg border border-[#F05252]/40 bg-[#F05252]/10 p-3 text-xs text-[#F05252]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="button"
              disabled={!selectedFile || submitting}
              onClick={() => handleAnalyze()}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-[#3478F6] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2968DE] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analyzing APK...
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" />
                  Start Static Analysis
                </>
              )}
            </button>

            {/* Demo APK launchers */}
            <div className="mt-6 border-t border-[#1E2D45] pt-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#9AA9BF]">
                Demonstration APK Samples
              </div>
              <p className="mt-1 text-[11px] text-[#9AA9BF]">
                Generates a harmless synthetic .apk archive on the backend and runs the complete pipeline.
              </p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleAnalyze("banking")}
                  className="rounded-lg border border-[#F4B942]/35 bg-[#F4B942]/10 px-3 py-2 text-xs font-medium text-[#F4B942] hover:bg-[#F4B942]/20 disabled:opacity-50"
                >
                  Demo Suspicious APK
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleAnalyze("clean")}
                  className="rounded-lg border border-[#20C997]/35 bg-[#20C997]/10 px-3 py-2 text-xs font-medium text-[#20C997] hover:bg-[#20C997]/20 disabled:opacity-50"
                >
                  Demo Benign APK
                </button>
              </div>
            </div>
          </SurfaceCard>

          {/* Status & Results Panel */}
          <div className="space-y-5 lg:col-span-7">
            {submitting && result && (
              <SurfaceCard className="p-5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold text-[#25C9E8]">
                    {result.case_id} · {result.progress_stage}
                  </span>
                  <span className="font-mono text-[#F5F7FC]">{result.progress_percent}%</span>
                </div>
                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#0D1525]">
                  <div
                    className="h-full bg-[#3478F6] transition-all duration-300"
                    style={{ width: `${result.progress_percent}%` }}
                  />
                </div>
              </SurfaceCard>
            )}

            {!result && !submitting && (
              <SurfaceCard className="flex h-full min-h-[320px] flex-col items-center justify-center p-8 text-center">
                <Smartphone className="h-10 w-10 text-[#3478F6]/70" />
                <h3 className="mt-3 text-base font-semibold text-[#F5F7FC]">
                  Ready for Static APK Inspection
                </h3>
                <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#9AA9BF]">
                  Upload an Android APK or click one of the demonstration sample buttons to inspect
                  permissions, certificates, embedded URLs, and Hindsight cross-case correlations.
                </p>
              </SurfaceCard>
            )}

            {result && result.status === "completed" && result.apk_metadata && (
              <div className="space-y-5">
                {/* Top Summary */}
                <SurfaceCard className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold text-[#25C9E8]">
                          {result.case_id}
                        </span>
                        <RiskBadge classification={result.classification} />
                        <MemoryStatusBadge status={result.memory_status} />
                        {result.is_demo && (
                          <span className="rounded bg-[#F4B942]/15 px-2 py-0.5 font-mono text-[10px] text-[#F4B942]">
                            DEMO SAMPLE
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2 text-lg font-bold text-[#F5F7FC]">
                        {result.apk_metadata.app_name || result.sample_name}
                      </h3>
                      <p className="font-mono text-xs text-[#9AA9BF]">
                        Package: {result.apk_metadata.package_name || "Unavailable"} · Version:{" "}
                        {result.apk_metadata.version_name || "n/a"} · Engine:{" "}
                        {result.apk_metadata.analyzer_engine}
                      </p>
                    </div>
                    <Link
                      href={`/app/reports/${result.case_id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#3478F6] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#2968DE]"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Full Investigation Report
                    </Link>
                  </div>

                  <div className="mt-4 rounded-lg border border-[#1E2D45] bg-[#0D1525] p-3 font-mono text-[11px] text-[#9AA9BF] break-all">
                    <span className="text-[#F5F7FC]">SHA-256: </span>
                    {result.apk_metadata.sha256}
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
                    <div className="rounded-lg bg-[#0D1525] p-3">
                      <div className="text-[#9AA9BF]">Permissions</div>
                      <div className="mt-1 text-lg font-bold text-[#F5F7FC]">
                        {result.apk_metadata.permissions.length}
                      </div>
                    </div>
                    <div className="rounded-lg bg-[#0D1525] p-3">
                      <div className="text-[#9AA9BF]">Activities</div>
                      <div className="mt-1 text-lg font-bold text-[#F5F7FC]">
                        {result.apk_metadata.activities.length}
                      </div>
                    </div>
                    <div className="rounded-lg bg-[#0D1525] p-3">
                      <div className="text-[#9AA9BF]">Embedded URLs</div>
                      <div className="mt-1 text-lg font-bold text-[#25C9E8]">
                        {result.apk_metadata.embedded_urls.length}
                      </div>
                    </div>
                    <div className="rounded-lg bg-[#0D1525] p-3">
                      <div className="text-[#9AA9BF]">Historical Matches</div>
                      <div className="mt-1 text-lg font-bold text-[#20C997]">
                        {result.historical_match_count}
                      </div>
                    </div>
                  </div>
                </SurfaceCard>

                {/* Permission Risk Breakdown Chart + Embedded URLs */}
                <div className="grid gap-5 md:grid-cols-2">
                  <SurfaceCard className="p-5">
                    <h4 className="text-sm font-semibold text-[#F5F7FC]">Permission Risk Breakdown</h4>
                    <div className="mt-3 h-44 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={permissionChartData}>
                          <CartesianGrid stroke="#1E2D45" strokeDasharray="3 3" />
                          <XAxis dataKey="level" stroke="#9AA9BF" fontSize={10} />
                          <YAxis stroke="#9AA9BF" fontSize={10} allowDecimals={false} />
                          <Tooltip
                            contentStyle={{ backgroundColor: "#0D1525", borderColor: "#1E2D45", fontSize: 12 }}
                          />
                          <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                            {permissionChartData.map((entry) => (
                              <Cell key={entry.key} fill={PERM_COLORS[entry.key] || "#3478F6"} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </SurfaceCard>

                  <SurfaceCard className="p-5">
                    <h4 className="text-sm font-semibold text-[#F5F7FC]">Embedded Network Indicators</h4>
                    <div className="mt-3 space-y-2 max-h-44 overflow-y-auto">
                      {result.apk_metadata.embedded_urls.length === 0 ? (
                        <p className="text-xs text-[#9AA9BF]">No embedded HTTP/HTTPS URLs detected.</p>
                      ) : (
                        result.apk_metadata.embedded_urls.map((u) => (
                          <div
                            key={u}
                            className="flex items-center justify-between gap-2 rounded-lg border border-[#1E2D45] bg-[#0D1525] px-3 py-2 text-xs"
                          >
                            <span className="truncate font-mono text-[#25C9E8]">{u}</span>
                            <Link
                              href={`/app/website?url=${encodeURIComponent(u)}`}
                              className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-[#3478F6] hover:underline"
                            >
                              Analyze <ExternalLink className="h-3 w-3" />
                            </Link>
                          </div>
                        ))
                      )}
                    </div>
                  </SurfaceCard>
                </div>

                {/* Extracted Indicators & Historical Matches */}
                <SurfaceCard className="p-5">
                  <h4 className="text-sm font-semibold text-[#F5F7FC]">
                    Technical Indicators &amp; Hindsight Correlations
                  </h4>
                  <div className="mt-3 space-y-2">
                    {result.indicators.map((ind, idx) => (
                      <div
                        key={`${ind.value}-${idx}`}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#1E2D45] bg-[#0D1525] p-3 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-[#111C2E] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#25C9E8]">
                              {ind.type}
                            </span>
                            <span className="font-mono font-medium text-[#F5F7FC] break-all">
                              {ind.value}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-[#9AA9BF]">{ind.description}</p>
                        </div>
                        <ProvenanceBadge provenance={ind.provenance} />
                      </div>
                    ))}
                  </div>

                  {result.historical_matches.length > 0 && (
                    <div className="mt-5 border-t border-[#1E2D45] pt-4">
                      <h5 className="text-xs font-semibold uppercase tracking-wider text-[#20C997]">
                        Recalled Historical Matches ({result.historical_matches.length})
                      </h5>
                      <div className="mt-2.5 space-y-2">
                        {result.historical_matches.map((m) => (
                          <div
                            key={m.case_id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#20C997]/30 bg-[#20C997]/5 p-3 text-xs"
                          >
                            <div>
                              <span className="font-mono font-semibold text-[#20C997]">{m.case_id}</span>{" "}
                              <span className="text-[#F5F7FC]">· {m.sample_name}</span>
                              <p className="mt-0.5 text-[11px] text-[#9AA9BF]">{m.relationship_summary}</p>
                            </div>
                            <Link
                              href={`/app/reports/${m.case_id}`}
                              className="text-xs font-medium text-[#25C9E8] hover:underline"
                            >
                              View Case
                            </Link>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {result.report && (
                    <div className="mt-5 rounded-lg border border-[#3478F6]/30 bg-[#0D1525] p-4">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#25C9E8]">
                        <CheckCircle2 className="h-4 w-4" />
                        Contextual Explanation ({result.report.ai_engine})
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-[#F5F7FC]/90">
                        {result.report.ai_contextual_explanation}
                      </p>
                    </div>
                  )}
                </SurfaceCard>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
