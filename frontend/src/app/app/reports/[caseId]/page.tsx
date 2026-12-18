"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Download, Printer } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  DemoBanner,
  MemoryStatusBadge,
  ProvenanceBadge,
  RiskBadge,
  SampleTypeBadge,
  SurfaceCard,
} from "@/components/ui/Badges";
import { fetchInvestigationById } from "@/services/api";
import type { InvestigationRecord } from "@/types/aegix";

export default function CaseReportDetailPage() {
  const params = useParams<{ caseId: string }>();
  const caseId = params?.caseId || "";
  const [record, setRecord] = useState<InvestigationRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!caseId) return;
    fetchInvestigationById(caseId)
      .then((res) => {
        setRecord(res.data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Report not found.");
        setLoading(false);
      });
  }, [caseId]);

  const handleDownloadJson = () => {
    if (!record) return;
    const blob = new Blob([JSON.stringify(record, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${record.case_id}-aegix-report.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell
      title={`Investigation Report · ${caseId}`}
      subtitle="Structured 11-section technical intelligence dossier with evidence provenance."
    >
      {loading ? (
        <div className="p-8 text-center text-xs text-[#9AA9BF]">Loading report...</div>
      ) : error || !record ? (
        <SurfaceCard className="p-8 text-center">
          <p className="text-sm font-semibold text-[#F05252]">{error || "Investigation not found."}</p>
          <Link href="/app/history" className="mt-3 inline-block text-xs text-[#25C9E8] hover:underline">
            &larr; Return to Investigation History
          </Link>
        </SurfaceCard>
      ) : (
        <div className="space-y-5">
          {/* Action Toolbar */}
          <div className="no-print flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/app/history"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9AA9BF] hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to History
            </Link>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleDownloadJson}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E2D45] bg-[#111C2E] px-3.5 py-2 text-xs font-semibold text-[#F5F7FC] hover:border-[#25C9E8]"
              >
                <Download className="h-3.5 w-3.5" />
                Export JSON
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#3478F6] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#2968DE]"
              >
                <Printer className="h-3.5 w-3.5" />
                Print / Save PDF
              </button>
            </div>
          </div>

          {record.is_demo && (
            <DemoBanner
              title="SYNTHETIC DEMONSTRATION REPORT"
              message="This dossier documents synthetic demonstration data (RFC 2606 .test domains / test APKs) and should not be treated as a real-world malware verdict."
            />
          )}

          {/* Header Summary */}
          <SurfaceCard className="print-surface p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-base font-bold text-[#25C9E8]">{record.case_id}</span>
                  <SampleTypeBadge type={record.sample_type} />
                  <RiskBadge classification={record.classification} />
                  <MemoryStatusBadge status={record.memory_status} />
                </div>
                <h2 className="mt-2.5 break-all text-xl font-bold text-[#F5F7FC]">{record.sample_name}</h2>
                <p className="mt-1 font-mono text-xs text-[#9AA9BF]">
                  Created: {record.created_at} · Confidence: {(record.confidence_score * 100).toFixed(0)}%
                </p>
              </div>
            </div>
          </SurfaceCard>

          {record.report ? (
            <div className="space-y-5">
              {/* 1 & 2 */}
              <div className="grid gap-5 lg:grid-cols-2">
                <SurfaceCard className="print-surface p-5">
                  <h3 className="font-mono text-xs uppercase tracking-wider text-[#25C9E8]">
                    1. Investigation Overview
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#F5F7FC]/90">
                    {record.report.investigation_overview}
                  </p>
                </SurfaceCard>

                <SurfaceCard className="print-surface p-5">
                  <h3 className="font-mono text-xs uppercase tracking-wider text-[#25C9E8]">
                    2. Sample Information
                  </h3>
                  <dl className="mt-2.5 space-y-1.5 text-xs">
                    {Object.entries(record.report.sample_information).map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-4 border-b border-[#1E2D45]/60 pb-1">
                        <dt className="font-mono text-[#9AA9BF]">{k}</dt>
                        <dd className="break-all text-right font-mono text-[#F5F7FC]">{String(v)}</dd>
                      </div>
                    ))}
                  </dl>
                </SurfaceCard>
              </div>

              {/* 3. Technical Findings */}
              <SurfaceCard className="print-surface p-5">
                <h3 className="font-mono text-xs uppercase tracking-wider text-[#25C9E8]">
                  3. Technical Findings ({record.report.technical_findings.length})
                </h3>
                <div className="mt-3 space-y-2">
                  {record.report.technical_findings.map((ind, idx) => (
                    <div
                      key={`${ind.value}-${idx}`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#1E2D45] bg-[#0D1525] p-3 text-xs"
                    >
                      <div>
                        <span className="font-mono font-semibold text-[#25C9E8]">[{ind.type}]</span>{" "}
                        <span className="font-mono text-[#F5F7FC]">{ind.value}</span>
                        <p className="mt-0.5 text-[11px] text-[#9AA9BF]">{ind.description}</p>
                      </div>
                      <ProvenanceBadge provenance={ind.provenance} />
                    </div>
                  ))}
                </div>
              </SurfaceCard>

              {/* 4 & 5. Risk Classification & Supporting Evidence */}
              <SurfaceCard className="print-surface p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-mono text-xs uppercase tracking-wider text-[#25C9E8]">
                    4 &amp; 5. Risk Classification &amp; Supporting Evidence
                  </h3>
                  <RiskBadge classification={record.report.risk_classification} />
                </div>
                <ul className="mt-3 list-disc space-y-1.5 pl-5 text-xs text-[#F5F7FC]/90">
                  {record.report.evidence_supporting_assessment.map((ev, i) => (
                    <li key={i}>{ev}</li>
                  ))}
                </ul>
              </SurfaceCard>

              {/* 6 & 7. Historical Intelligence & Hindsight Memories */}
              <div className="grid gap-5 lg:grid-cols-2">
                <SurfaceCard className="print-surface p-5">
                  <h3 className="font-mono text-xs uppercase tracking-wider text-[#25C9E8]">
                    6. Historical Intelligence ({record.report.historical_intelligence.length})
                  </h3>
                  {record.report.historical_intelligence.length === 0 ? (
                    <p className="mt-2.5 text-xs text-[#9AA9BF]">No prior correlated cases found.</p>
                  ) : (
                    <div className="mt-3 space-y-2">
                      {record.report.historical_intelligence.map((hm) => (
                        <div key={hm.case_id} className="rounded-lg border border-[#1E2D45] bg-[#0D1525] p-3 text-xs">
                          <div className="flex items-center justify-between">
                            <Link href={`/app/reports/${hm.case_id}`} className="font-mono font-semibold text-[#20C997] hover:underline">
                              {hm.case_id}
                            </Link>
                            <span className="font-mono text-[11px] text-[#9AA9BF]">
                              {(hm.similarity_score * 100).toFixed(0)}% overlap
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-[#9AA9BF]">{hm.relationship_summary}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </SurfaceCard>

                <SurfaceCard className="print-surface p-5">
                  <h3 className="font-mono text-xs uppercase tracking-wider text-[#25C9E8]">
                    7. Retrieved Hindsight Memories ({record.report.retrieved_hindsight_memories.length})
                  </h3>
                  {record.report.retrieved_hindsight_memories.length === 0 ? (
                    <p className="mt-2.5 text-xs text-[#9AA9BF]">
                      No prior Hindsight memories matched at analysis time.
                    </p>
                  ) : (
                    <div className="mt-3 space-y-2">
                      {record.report.retrieved_hindsight_memories.map((mem, i) => (
                        <div key={i} className="rounded-lg border border-[#1E2D45] bg-[#0D1525] p-3 text-xs">
                          <div className="font-mono text-[11px] text-[#25C9E8]">
                            {String(mem.source_case || "memory")} · {String(mem.memory_type || "observation")}
                          </div>
                          <p className="mt-1 text-[#F5F7FC]/90">{String(mem.text || "")}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </SurfaceCard>
              </div>

              {/* 8 & 9. AI Contextual Explanation & Similarities/Differences */}
              <SurfaceCard className="print-surface p-5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-mono text-xs uppercase tracking-wider text-[#F4B942]">
                    8 &amp; 9. AI Contextual Explanation &amp; Comparative Analysis
                  </h3>
                  <span className="rounded bg-[#0D1525] px-2 py-0.5 font-mono text-[10px] text-[#9AA9BF]">
                    Engine: {record.report.ai_engine}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[#F5F7FC]/90">
                  {record.report.ai_contextual_explanation}
                </p>

                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <div className="rounded-lg border border-[#1E2D45] bg-[#0D1525] p-3 text-xs">
                    <div className="font-semibold text-[#20C997]">Similarities</div>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[#9AA9BF]">
                      {record.report.similarities_and_differences.similarities.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-lg border border-[#1E2D45] bg-[#0D1525] p-3 text-xs">
                    <div className="font-semibold text-[#F4B942]">Differences</div>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[#9AA9BF]">
                      {record.report.similarities_and_differences.differences.map((d, i) => (
                        <li key={i}>{d}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </SurfaceCard>

              {/* 10 & 11. Limitations & Recommended Defensive Actions */}
              <div className="grid gap-5 lg:grid-cols-2">
                <SurfaceCard className="print-surface p-5">
                  <h3 className="font-mono text-xs uppercase tracking-wider text-[#9AA9BF]">
                    10. Confidence &amp; Limitations
                  </h3>
                  <ul className="mt-3 list-disc space-y-1.5 pl-5 text-xs text-[#9AA9BF]">
                    {record.report.confidence_and_limitations.map((lim, i) => (
                      <li key={i}>{lim}</li>
                    ))}
                  </ul>
                </SurfaceCard>

                <SurfaceCard className="print-surface p-5">
                  <h3 className="font-mono text-xs uppercase tracking-wider text-[#20C997]">
                    11. Recommended Defensive Actions
                  </h3>
                  <ul className="mt-3 list-disc space-y-1.5 pl-5 text-xs text-[#F5F7FC]/90">
                    {record.report.recommended_defensive_actions.map((act, i) => (
                      <li key={i}>{act}</li>
                    ))}
                  </ul>
                </SurfaceCard>
              </div>
            </div>
          ) : (
            <SurfaceCard className="p-6 text-xs text-[#9AA9BF]">
              Structured report payload is unavailable for this case (status: {record.status}).
            </SurfaceCard>
          )}
        </div>
      )}
    </AppShell>
  );
}
