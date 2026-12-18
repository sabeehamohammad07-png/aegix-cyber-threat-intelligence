"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Filter, RefreshCw, Search } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  DemoBanner,
  MemoryStatusBadge,
  RiskBadge,
  SampleTypeBadge,
  SurfaceCard,
} from "@/components/ui/Badges";
import { fetchInvestigations } from "@/services/api";
import type { InvestigationRecord } from "@/types/aegix";

function HistoryContent() {
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [sampleType, setSampleType] = useState("all");
  const [classification, setClassification] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [records, setRecords] = useState<InvestigationRecord[]>([]);
  const [offlineFallback, setOfflineFallback] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    const res = await fetchInvestigations({
      sample_type: sampleType,
      classification,
      search: search.trim() || undefined,
      date_from: dateFrom || undefined,
      date_to: dateTo || undefined,
    });
    setRecords(res.data);
    setOfflineFallback(res.offlineDemoFallback);
    setLoading(false);
  }, [sampleType, classification, search, dateFrom, dateTo]);

  useEffect(() => {
    const q = searchParams.get("search");
    if (q !== null) setSearch(q);
  }, [searchParams]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  return (
    <AppShell
      title="Investigation History"
      subtitle="Searchable persistent archive of APK and website investigations with risk and date filters."
    >
      <div className="space-y-5">
        {offlineFallback && (
          <DemoBanner
            title="DEMO OFFLINE ARCHIVE"
            message="Showing synthetic demonstration records because the backend API is not currently reachable."
          />
        )}

        <SurfaceCard className="p-4">
          <div className="grid gap-3 md:grid-cols-6">
            <div className="relative md:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9AA9BF]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Case ID, domain, filename, SHA-256..."
                className="w-full rounded-lg border border-[#1E2D45] bg-[#0D1525] py-2 pl-9 pr-3 text-xs text-[#F5F7FC] focus:border-[#3478F6] focus:outline-none"
              />
            </div>

            <select
              value={sampleType}
              onChange={(e) => setSampleType(e.target.value)}
              aria-label="Filter by sample type"
              className="rounded-lg border border-[#1E2D45] bg-[#0D1525] px-3 py-2 text-xs text-[#F5F7FC]"
            >
              <option value="all">All Types</option>
              <option value="apk">Android APK</option>
              <option value="website">Website / URL</option>
            </select>

            <select
              value={classification}
              onChange={(e) => setClassification(e.target.value)}
              aria-label="Filter by classification"
              className="rounded-lg border border-[#1E2D45] bg-[#0D1525] px-3 py-2 text-xs text-[#F5F7FC]"
            >
              <option value="all">All Classifications</option>
              <option value="high_risk">High Risk</option>
              <option value="suspicious">Suspicious</option>
              <option value="benign_indicators">Benign Indicators</option>
              <option value="inconclusive">Inconclusive</option>
            </select>

            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="Date from"
              className="rounded-lg border border-[#1E2D45] bg-[#0D1525] px-3 py-2 text-xs text-[#F5F7FC]"
            />

            <div className="flex gap-2">
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                aria-label="Date to"
                className="w-full rounded-lg border border-[#1E2D45] bg-[#0D1525] px-3 py-2 text-xs text-[#F5F7FC]"
              />
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setSampleType("all");
                  setClassification("all");
                  setDateFrom("");
                  setDateTo("");
                }}
                title="Reset filters"
                className="rounded-lg border border-[#1E2D45] bg-[#0D1525] px-2.5 text-[#9AA9BF] hover:text-white"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </SurfaceCard>

        <SurfaceCard className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#1E2D45] px-5 py-3.5">
            <div className="flex items-center gap-2 text-xs font-medium text-[#9AA9BF]">
              <Filter className="h-3.5 w-3.5 text-[#25C9E8]" />
              {records.length} investigation record(s)
            </div>
          </div>

          {loading ? (
            <div className="p-8 text-center text-xs text-[#9AA9BF]">Loading investigations...</div>
          ) : records.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-medium text-[#F5F7FC]">No matching investigations</p>
              <p className="mt-1 text-xs text-[#9AA9BF]">
                Adjust your search filters or submit a new APK / URL analysis.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#1E2D45] bg-[#0D1525] text-[#9AA9BF]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Case ID</th>
                    <th className="px-4 py-3 font-medium">Type</th>
                    <th className="px-4 py-3 font-medium">Sample / URL</th>
                    <th className="px-4 py-3 font-medium">Timestamp</th>
                    <th className="px-4 py-3 font-medium">Classification</th>
                    <th className="px-4 py-3 font-medium">Matches</th>
                    <th className="px-4 py-3 font-medium">Memory</th>
                    <th className="px-4 py-3 font-medium text-right">Report</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E2D45]">
                  {records.map((rec) => (
                    <tr key={rec.case_id} className="hover:bg-[#162339]/50">
                      <td className="px-4 py-3 font-mono font-semibold text-[#25C9E8]">
                        <Link href={`/app/reports/${rec.case_id}`} className="hover:underline">
                          {rec.case_id}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <SampleTypeBadge type={rec.sample_type} />
                      </td>
                      <td className="max-w-xs truncate px-4 py-3 font-medium text-[#F5F7FC]">
                        {rec.sample_name}
                      </td>
                      <td className="px-4 py-3 font-mono text-[#9AA9BF]">
                        {rec.created_at.replace("T", " ").slice(0, 16)}
                      </td>
                      <td className="px-4 py-3">
                        <RiskBadge classification={rec.classification} />
                      </td>
                      <td className="px-4 py-3 font-mono text-[#25C9E8]">
                        {rec.historical_match_count}
                      </td>
                      <td className="px-4 py-3">
                        <MemoryStatusBadge status={rec.memory_status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/app/reports/${rec.case_id}`}
                          className="rounded-md border border-[#1E2D45] bg-[#0D1525] px-2.5 py-1 text-xs font-medium text-[#F5F7FC] hover:border-[#3478F6]"
                        >
                          Open Report
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SurfaceCard>
      </div>
    </AppShell>
  );
}

export default function InvestigationHistoryPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#080D19]" />}>
      <HistoryContent />
    </Suspense>
  );
}
