"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Brain,
  CheckCircle2,
  Database,
  Loader2,
  Search,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { DemoBanner, SurfaceCard } from "@/components/ui/Badges";
import {
  fetchInvestigations,
  fetchMemoryActivity,
  fetchMemoryStatus,
  runMemoryRecall,
  runMemoryReflect,
  runMemoryRetain,
} from "@/services/api";
import type {
  HindsightOperationRecord,
  InvestigationRecord,
  MemoryStatusResponse,
} from "@/types/aegix";

export default function HindsightMemoryPage() {
  const [status, setStatus] = useState<MemoryStatusResponse | null>(null);
  const [activity, setActivity] = useState<HindsightOperationRecord[]>([]);
  const [cases, setCases] = useState<InvestigationRecord[]>([]);
  const [recallQuery, setRecallQuery] = useState("securebank 198.51.100.42 CERT-DEMO-001");
  const [reflectQuery, setReflectQuery] = useState(
    "What recurring indicators connect previous APK and website investigations?"
  );
  const [retainCaseId, setRetainCaseId] = useState("AEG-2026-001");
  const [analystFeedback, setAnalystFeedback] = useState("Confirmed suspicious indicator overlap.");

  const [recallResults, setRecallResults] = useState<Array<Record<string, unknown>>>([]);
  const [reflectOutput, setReflectOutput] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [actionErr, setActionErr] = useState<string | null>(null);
  const [busyOp, setBusyOp] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    const [st, act, inv] = await Promise.all([
      fetchMemoryStatus(),
      fetchMemoryActivity(),
      fetchInvestigations(),
    ]);
    setStatus(st.data);
    setActivity(act.data);
    setCases(inv.data);
    if (inv.data.length > 0 && !inv.data.some((c) => c.case_id === retainCaseId)) {
      setRetainCaseId(inv.data[0].case_id);
    }
  }, [retainCaseId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleRecall = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyOp("recall");
    setActionErr(null);
    setActionMsg(null);
    try {
      const res = await runMemoryRecall({ query: recallQuery, limit: 6 });
      setRecallResults(res.results);
      setActionMsg(`Recall executed (${res.operation.mode}, status=${res.operation.status}).`);
      await loadAll();
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : "Recall failed.");
    } finally {
      setBusyOp(null);
    }
  };

  const handleReflect = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyOp("reflect");
    setActionErr(null);
    setActionMsg(null);
    try {
      const res = await runMemoryReflect({ query: reflectQuery });
      setReflectOutput(res.reflection.text);
      setActionMsg(`Reflect executed (${res.operation.mode}, status=${res.operation.status}).`);
      await loadAll();
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : "Reflect failed.");
    } finally {
      setBusyOp(null);
    }
  };

  const handleRetain = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyOp("retain");
    setActionErr(null);
    setActionMsg(null);
    try {
      const op = await runMemoryRetain({
        case_id: retainCaseId,
        analyst_feedback: analystFeedback,
        confirmation_status: "analyst_confirmed",
      });
      setActionMsg(`Retain completed for ${retainCaseId} (status=${op.status}, mode=${op.mode}).`);
      await loadAll();
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : "Retain failed.");
    } finally {
      setBusyOp(null);
    }
  };

  const retainCount = activity.filter((a) => a.operation === "retain").length;
  const recallCount = activity.filter((a) => a.operation === "recall").length;
  const reflectCount = activity.filter((a) => a.operation === "reflect").length;

  return (
    <AppShell
      title="Hindsight Persistent Memory"
      subtitle="Dedicated threat intelligence memory bank implementing Retain, Recall, and Reflect operations."
    >
      <div className="space-y-6">
        {status && !status.connected && (
          <DemoBanner
            title={status.mode === "error" ? "HINDSIGHT CONNECTION ERROR" : "HINDSIGHT DEMO MODE"}
            message={
              status.last_error
                ? `${status.last_error} — AEGIX never fakes live Hindsight connections.`
                : "HINDSIGHT_BASE_URL is not configured. Operations below run against the transparent local SQLite Demo Memory Adapter."
            }
          />
        )}

        {/* Bank Status Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SurfaceCard className="p-4">
            <div className="text-xs text-[#9AA9BF]">Memory Bank ID</div>
            <div className="mt-1.5 font-mono text-sm font-bold text-[#25C9E8]">
              {status?.bank_id || "aegix-threat-intelligence"}
            </div>
            <div className="mt-1 text-[11px] text-[#9AA9BF]">
              Mode: <span className="text-[#F5F7FC]">{status?.mode || "checking..."}</span>
            </div>
          </SurfaceCard>

          <SurfaceCard className="p-4">
            <div className="text-xs text-[#9AA9BF]">Connection State</div>
            <div className="mt-1.5 flex items-center gap-2 text-sm font-bold">
              {status?.connected ? (
                <span className="inline-flex items-center gap-1.5 text-[#20C997]">
                  <CheckCircle2 className="h-4 w-4" /> Live Hindsight Connected
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[#F4B942]">
                  <AlertTriangle className="h-4 w-4" /> {status?.mode === "error" ? "Connection Error" : "Demo / Unconfigured"}
                </span>
              )}
            </div>
          </SurfaceCard>

          <SurfaceCard className="p-4">
            <div className="text-xs text-[#9AA9BF]">Retained Investigations</div>
            <div className="mt-1.5 text-2xl font-bold text-[#F5F7FC]">
              {status?.total_retained_investigations ?? 0}
            </div>
          </SurfaceCard>

          <SurfaceCard className="p-4">
            <div className="text-xs text-[#9AA9BF]">Recorded Operations</div>
            <div className="mt-1.5 text-2xl font-bold text-[#20C997]">
              {status?.total_operations ?? activity.length}
            </div>
          </SurfaceCard>
        </div>

        {/* RETAIN -> RECALL -> REFLECT Pipeline */}
        <SurfaceCard className="p-5">
          <h2 className="text-sm font-semibold text-[#F5F7FC]">
            Hindsight Cognitive Memory Pipeline
          </h2>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-[#3478F6]/35 bg-[#0D1525] p-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#3478F6]">
                  <Database className="h-4 w-4" /> 1. RETAIN
                </span>
                <span className="font-mono text-xs text-[#9AA9BF]">{retainCount} ops</span>
              </div>
              <p className="mt-2 text-xs text-[#9AA9BF]">
                Commits normalized indicators, hashes, domains, and analyst confirmation status—never raw malware binaries.
              </p>
            </div>

            <div className="rounded-xl border border-[#25C9E8]/35 bg-[#0D1525] p-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#25C9E8]">
                  <Search className="h-4 w-4" /> 2. RECALL
                </span>
                <span className="font-mono text-xs text-[#9AA9BF]">{recallCount} ops</span>
              </div>
              <p className="mt-2 text-xs text-[#9AA9BF]">
                Retrieves matching historical cases, shared domains, and prior assessments via semantic + entity recall.
              </p>
            </div>

            <div className="rounded-xl border border-[#20C997]/35 bg-[#0D1525] p-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#20C997]">
                  <Sparkles className="h-4 w-4" /> 3. REFLECT
                </span>
                <span className="font-mono text-xs text-[#9AA9BF]">{reflectCount} ops</span>
              </div>
              <p className="mt-2 text-xs text-[#9AA9BF]">
                Synthesizes similarities, differences, and remaining uncertainty across retained memory facts.
              </p>
            </div>
          </div>
        </SurfaceCard>

        {actionMsg && (
          <div className="rounded-lg border border-[#20C997]/40 bg-[#20C997]/10 px-4 py-2.5 text-xs text-[#20C997]">
            {actionMsg}
          </div>
        )}
        {actionErr && (
          <div className="rounded-lg border border-[#F05252]/40 bg-[#F05252]/10 px-4 py-2.5 text-xs text-[#F05252]">
            {actionErr}
          </div>
        )}

        {/* Interactive Retain / Recall / Reflect Controls */}
        <div className="grid gap-5 lg:grid-cols-3">
          {/* Recall */}
          <SurfaceCard className="p-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[#25C9E8]">
              <Search className="h-4 w-4" /> Execute Recall
            </h3>
            <form onSubmit={handleRecall} className="mt-3 space-y-3">
              <textarea
                rows={2}
                value={recallQuery}
                onChange={(e) => setRecallQuery(e.target.value)}
                className="w-full rounded-lg border border-[#1E2D45] bg-[#0D1525] p-2.5 font-mono text-xs text-[#F5F7FC]"
              />
              <button
                type="submit"
                disabled={busyOp !== null}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#3478F6] px-3 py-2 text-xs font-semibold text-white hover:bg-[#2968DE] disabled:opacity-50"
              >
                {busyOp === "recall" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ArrowRight className="h-3.5 w-3.5" />}
                Run Recall Query
              </button>
            </form>
            {recallResults.length > 0 && (
              <div className="mt-3 space-y-2 max-h-48 overflow-y-auto">
                {recallResults.map((r, i) => (
                  <div key={i} className="rounded-lg border border-[#1E2D45] bg-[#0D1525] p-2.5 text-[11px]">
                    <div className="font-mono text-[#25C9E8]">
                      {String(r.source_case || "memory")} · {String(r.memory_type || "fact")}
                    </div>
                    <p className="mt-1 text-[#F5F7FC]/90">{String(r.text || "")}</p>
                  </div>
                ))}
              </div>
            )}
          </SurfaceCard>

          {/* Reflect */}
          <SurfaceCard className="p-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[#20C997]">
              <Brain className="h-4 w-4" /> Execute Reflect
            </h3>
            <form onSubmit={handleReflect} className="mt-3 space-y-3">
              <textarea
                rows={2}
                value={reflectQuery}
                onChange={(e) => setReflectQuery(e.target.value)}
                className="w-full rounded-lg border border-[#1E2D45] bg-[#0D1525] p-2.5 text-xs text-[#F5F7FC]"
              />
              <button
                type="submit"
                disabled={busyOp !== null}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#20C997] px-3 py-2 text-xs font-semibold text-[#080D19] hover:opacity-90 disabled:opacity-50"
              >
                {busyOp === "reflect" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                Run Reflect Synthesis
              </button>
            </form>
            {reflectOutput && (
              <div className="mt-3 rounded-lg border border-[#20C997]/30 bg-[#0D1525] p-3 text-xs leading-relaxed text-[#F5F7FC]/90">
                {reflectOutput}
              </div>
            )}
          </SurfaceCard>

          {/* Retain */}
          <SurfaceCard className="p-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[#3478F6]">
              <Database className="h-4 w-4" /> Retain Analyst Feedback
            </h3>
            <form onSubmit={handleRetain} className="mt-3 space-y-3">
              <select
                value={retainCaseId}
                onChange={(e) => setRetainCaseId(e.target.value)}
                aria-label="Select investigation case to retain"
                className="w-full rounded-lg border border-[#1E2D45] bg-[#0D1525] px-3 py-2 text-xs text-[#F5F7FC]"
              >
                {cases.map((c) => (
                  <option key={c.case_id} value={c.case_id}>
                    {c.case_id} — {c.sample_name.slice(0, 32)}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={analystFeedback}
                onChange={(e) => setAnalystFeedback(e.target.value)}
                placeholder="Analyst confirmation or context note"
                className="w-full rounded-lg border border-[#1E2D45] bg-[#0D1525] px-3 py-2 text-xs text-[#F5F7FC]"
              />
              <button
                type="submit"
                disabled={busyOp !== null || !retainCaseId}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#3478F6] bg-[#3478F6]/15 px-3 py-2 text-xs font-semibold text-[#F5F7FC] hover:bg-[#3478F6]/25 disabled:opacity-50"
              >
                {busyOp === "retain" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Database className="h-3.5 w-3.5" />}
                Retain into Hindsight
              </button>
            </form>
          </SurfaceCard>
        </div>

        {/* Visual Timeline */}
        <SurfaceCard className="p-5">
          <h3 className="text-sm font-semibold text-[#F5F7FC]">
            Memory Operations Timeline (RETAIN &rarr; RECALL &rarr; REFLECT)
          </h3>
          <div className="mt-4 space-y-3">
            {activity.length === 0 ? (
              <p className="text-xs text-[#9AA9BF]">No memory operations logged yet.</p>
            ) : (
              activity.map((op) => {
                const badgeColor =
                  op.operation === "retain"
                    ? "border-[#3478F6]/40 bg-[#3478F6]/15 text-[#3478F6]"
                    : op.operation === "recall"
                    ? "border-[#25C9E8]/40 bg-[#25C9E8]/15 text-[#25C9E8]"
                    : "border-[#20C997]/40 bg-[#20C997]/15 text-[#20C997]";

                return (
                  <div
                    key={op.id}
                    className="flex flex-col gap-2 rounded-xl border border-[#1E2D45] bg-[#0D1525] p-4 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${badgeColor}`}>
                          {op.operation}
                        </span>
                        {op.case_id && (
                          <span className="font-mono text-xs font-semibold text-[#F5F7FC]">
                            {op.case_id}
                          </span>
                        )}
                        <span className="rounded bg-[#111C2E] px-2 py-0.5 font-mono text-[10px] text-[#9AA9BF]">
                          {op.mode} · {op.status}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-[#F5F7FC]">{op.query_or_summary}</p>
                      <p className="text-[11px] text-[#9AA9BF]">{op.response_preview}</p>
                    </div>
                    <div className="shrink-0 text-right font-mono text-[11px] text-[#9AA9BF]">
                      <div>{op.timestamp.replace("T", " ").slice(0, 19)}</div>
                      <div>{op.latency_ms} ms</div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </SurfaceCard>
      </div>
    </AppShell>
  );
}
