"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  type Edge,
  type Node,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Network, Share2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { DemoBanner, SurfaceCard } from "@/components/ui/Badges";
import { fetchThreatIntelligence } from "@/services/api";
import type { ThreatIntelligenceResponse } from "@/types/aegix";

function styleNode(raw: ThreatIntelligenceResponse["nodes"][number]): Node {
  const kind = String(raw.data?.kind || "default");
  const borderColor =
    kind === "apk"
      ? "#3478F6"
      : kind === "website"
      ? "#25C9E8"
      : kind === "cert"
      ? "#F05252"
      : kind === "ip"
      ? "#F4B942"
      : "#20C997";

  return {
    id: raw.id,
    position: raw.position,
    data: { label: String(raw.data?.label || raw.id) },
    style: {
      background: "#111C2E",
      color: "#F5F7FC",
      border: `1px solid ${borderColor}`,
      borderRadius: 10,
      fontSize: 11,
      padding: "8px 12px",
      width: 230,
    },
  };
}

export default function ThreatIntelligencePage() {
  const [intel, setIntel] = useState<ThreatIntelligenceResponse | null>(null);
  const [offlineFallback, setOfflineFallback] = useState(false);

  useEffect(() => {
    fetchThreatIntelligence().then((res) => {
      setIntel(res.data);
      setOfflineFallback(res.offlineDemoFallback);
    });
  }, []);

  const nodes: Node[] = React.useMemo(
    () => (intel ? intel.nodes.map(styleNode) : []),
    [intel]
  );

  const edges: Edge[] = React.useMemo(
    () =>
      intel
        ? intel.edges.map((e) => ({
            id: e.id,
            source: e.source,
            target: e.target,
            label: e.label,
            animated: true,
            style: { stroke: "#25C9E8", strokeWidth: 1.5 },
            labelStyle: { fill: "#9AA9BF", fontSize: 10 },
            labelBgStyle: { fill: "#080D19" },
          }))
        : [],
    [intel]
  );

  return (
    <AppShell
      title="Shared Threat Intelligence Engine"
      subtitle="Cross-sample indicator graph linking Android APKs, websites, certificates, and IP observations."
    >
      <div className="space-y-6">
        {(intel?.is_demo || offlineFallback) && (
          <DemoBanner
            message="Graph edges are derived strictly from extracted and retrieved evidence. Shared infrastructure alone does not prove threat-actor attribution."
          />
        )}

        <SurfaceCard className="p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Network className="h-4 w-4 text-[#25C9E8]" />
              <h2 className="text-sm font-semibold text-[#F5F7FC]">
                Evidence Relationship Graph
              </h2>
            </div>
            <div className="flex flex-wrap gap-3 text-[11px] text-[#9AA9BF]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#3478F6]" /> APK Case
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#25C9E8]" /> Website Case
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#F4B942]" /> IP Indicator
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#F05252]" /> Signing Cert
              </span>
            </div>
          </div>

          <div className="h-[430px] w-full overflow-hidden rounded-xl border border-[#1E2D45] bg-[#080D19]">
            <ReactFlow nodes={nodes} edges={edges} fitView>
              <Background color="#1E2D45" gap={22} />
              <Controls />
              <MiniMap nodeColor="#3478F6" maskColor="rgba(8,13,25,0.7)" />
            </ReactFlow>
          </div>
        </SurfaceCard>

        <div className="grid gap-5 lg:grid-cols-2">
          <SurfaceCard className="p-5">
            <div className="flex items-center gap-2">
              <Share2 className="h-4 w-4 text-[#20C997]" />
              <h3 className="text-sm font-semibold text-[#F5F7FC]">
                Shared Technical Indicators
              </h3>
            </div>
            <div className="mt-3 space-y-2.5">
              {!intel || intel.shared_indicators.length === 0 ? (
                <p className="text-xs text-[#9AA9BF]">No shared multi-case indicators yet.</p>
              ) : (
                intel.shared_indicators.map((si) => (
                  <div
                    key={`${si.type}-${si.value}`}
                    className="rounded-lg border border-[#1E2D45] bg-[#0D1525] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-semibold text-[#25C9E8]">
                        [{si.type.toUpperCase()}] {si.value}
                      </span>
                      <span className="rounded bg-[#20C997]/15 px-2 py-0.5 font-mono text-[10px] text-[#20C997]">
                        {si.count} cases
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {si.case_ids.map((cid) => (
                        <Link
                          key={cid}
                          href={`/app/reports/${cid}`}
                          className="rounded border border-[#1E2D45] bg-[#111C2E] px-2 py-0.5 font-mono text-[10px] text-[#F5F7FC] hover:border-[#3478F6]"
                        >
                          {cid}
                        </Link>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </SurfaceCard>

          <SurfaceCard className="p-5">
            <h3 className="text-sm font-semibold text-[#F5F7FC]">
              Evidence-Backed Case Correlations
            </h3>
            <div className="mt-3 space-y-2.5">
              {!intel || intel.correlations.length === 0 ? (
                <p className="text-xs text-[#9AA9BF]">No case-to-case correlations yet.</p>
              ) : (
                intel.correlations.map((c, idx) => (
                  <div
                    key={`${c.source_case}-${c.target_case}-${idx}`}
                    className="rounded-lg border border-[#1E2D45] bg-[#0D1525] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-semibold text-[#F5F7FC]">
                        <Link href={`/app/reports/${c.source_case}`} className="text-[#25C9E8] hover:underline">
                          {c.source_case}
                        </Link>{" "}
                        &harr;{" "}
                        <Link href={`/app/reports/${c.target_case}`} className="text-[#25C9E8] hover:underline">
                          {c.target_case}
                        </Link>
                      </span>
                      <span className="font-mono text-[11px] text-[#F4B942]">
                        Score: {(c.similarity_score * 100).toFixed(0)}%
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] text-[#9AA9BF]">{c.summary}</p>
                  </div>
                ))
              )}
            </div>
          </SurfaceCard>
        </div>
      </div>
    </AppShell>
  );
}
