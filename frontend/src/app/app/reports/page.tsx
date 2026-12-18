"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, FileText } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { RiskBadge, SampleTypeBadge, SurfaceCard } from "@/components/ui/Badges";
import { fetchInvestigations } from "@/services/api";
import type { InvestigationRecord } from "@/types/aegix";

export default function ReportsIndexPage() {
  const [cases, setCases] = useState<InvestigationRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchInvestigations().then((res) => {
      setCases(res.data);
      setLoading(false);
    });
  }, []);

  return (
    <AppShell
      title="Investigation Reports"
      subtitle="Structured 11-section evidence reports with JSON and print/PDF export."
    >
      {loading ? (
        <div className="p-8 text-center text-xs text-[#9AA9BF]">Loading reports...</div>
      ) : cases.length === 0 ? (
        <SurfaceCard className="p-10 text-center">
          <p className="text-sm font-medium text-[#F5F7FC]">No reports available yet</p>
        </SurfaceCard>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {cases.map((c) => (
            <SurfaceCard key={c.case_id} className="p-5 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-sm font-bold text-[#25C9E8]">{c.case_id}</span>
                  <RiskBadge classification={c.classification} />
                </div>
                <h2 className="mt-2 truncate text-base font-semibold text-[#F5F7FC]">
                  {c.sample_name}
                </h2>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <SampleTypeBadge type={c.sample_type} />
                  <span className="font-mono text-[11px] text-[#9AA9BF]">
                    {c.created_at.slice(0, 10)} · {c.indicators.length} indicators ·{" "}
                    {c.historical_match_count} historical links
                  </span>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-[#1E2D45] flex justify-end">
                <Link
                  href={`/app/reports/${c.case_id}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#3478F6] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#2968DE]"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Open Full Report
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </SurfaceCard>
          ))}
        </div>
      )}
    </AppShell>
  );
}
