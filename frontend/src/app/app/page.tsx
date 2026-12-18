"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Brain,
  FileSearch,
  Globe,
  Network,
  Smartphone,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell } from "@/components/AppShell";
import {
  DemoBanner,
  MemoryStatusBadge,
  RiskBadge,
  SampleTypeBadge,
  SurfaceCard,
} from "@/components/ui/Badges";
import { fetchDashboardSummary } from "@/services/api";
import type { DashboardSummaryResponse } from "@/types/aegix";

const RISK_COLORS: Record<string, string> = {
  high_risk: "#F05252",
  suspicious: "#F4B942",
  benign_indicators: "#20C997",
  inconclusive: "#9AA9BF",
};

export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
  const [offlineFallback, setOfflineFallback] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    fetchDashboardSummary().then((res) => {
      if (!mounted) return;
      setSummary(res.data);
      setOfflineFallback(res.offlineDemoFallback);
      setLoading(false);
    });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <AppShell
      title="Threat Intelligence Overview"
      subtitle="Aggregated investigations, cross-sample relationships, and Hindsight memory activity."
    >
      {loading || !summary ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl border border-[#1E2D45] bg-[#111C2E]" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {(summary.has_demo_records || offlineFallback) && (
            <DemoBanner
              title={offlineFallback ? "DEMO DATA (BACKEND OFFLINE)" : "DEMO DATA INCLUDED"}
              message={
                offlineFallback
                  ? "Backend API is unreachable or unconfigured; showing synthetic demonstration records. Configure NEXT_PUBLIC_API_BASE_URL to connect live FastAPI & Hindsight services."
                  : "Metrics reflect stored database records including clearly labeled synthetic demonstration cases (RFC 2606 .test domains)."
              }
            />
          )}

          {/* Quick Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/app/apk"
                className="inline-flex items-center gap-2 rounded-lg bg-[#3478F6] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2968DE]"
              >
                <Smartphone className="h-4 w-4" />
                New APK Investigation
              </Link>
              <Link
                href="/app/website"
                className="inline-flex items-center gap-2 rounded-lg border border-[#1E2D45] bg-[#111C2E] px-4 py-2 text-xs font-semibold text-[#F5F7FC] hover:border-[#25C9E8]/50"
              >
                <Globe className="h-4 w-4 text-[#25C9E8]" />
                Analyze Website URL
              </Link>
            </div>
            <span className="rounded-md border border-[#1E2D45] bg-[#0D1525] px-2.5 py-1 font-mono text-[11px] uppercase text-[#9AA9BF]">
              Mode: {summary.mode}
            </span>
          </div>

          {/* 6 Summary Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {[
              { label: "Total Investigations", value: summary.total_investigations, icon: FileSearch, color: "text-[#F5F7FC]" },
              { label: "APK Analyses", value: summary.apk_analyses, icon: Smartphone, color: "text-[#3478F6]" },
              { label: "Website Analyses", value: summary.website_analyses, icon: Globe, color: "text-[#25C9E8]" },
              { label: "Suspicious Findings", value: summary.suspicious_findings, icon: AlertTriangle, color: "text-[#F4B942]" },
              { label: "Historical Links", value: summary.historical_relationships, icon: Network, color: "text-[#25C9E8]" },
              { label: "Memory Records", value: summary.memory_records, icon: Brain, color: "text-[#20C997]" },
            ].map((kpi) => {
              const Icon = kpi.icon;
              return (
                <SurfaceCard key={kpi.label} className="p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#9AA9BF]">{kpi.label}</span>
                    <Icon className={`h-4 w-4 ${kpi.color}`} />
                  </div>
                  <div className={`mt-2 text-2xl font-bold ${kpi.color}`}>{kpi.value}</div>
                </SurfaceCard>
              );
            })}
          </div>

          {/* 4 Charts */}
          <div className="grid gap-5 lg:grid-cols-2">
            {/* 1. Investigation Activity Over Time */}
            <SurfaceCard className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-[#F5F7FC]">Investigation Activity Over Time</h2>
                  <p className="text-xs text-[#9AA9BF]">Daily APK and URL investigations stored</p>
                </div>
                <Activity className="h-4 w-4 text-[#25C9E8]" />
              </div>
              <div className="h-56 w-full">
                {summary.activity_over_time.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-xs text-[#9AA9BF]">
                    No investigation activity recorded yet.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={summary.activity_over_time}>
                      <CartesianGrid stroke="#1E2D45" strokeDasharray="3 3" />
                      <XAxis dataKey="date" stroke="#9AA9BF" fontSize={11} />
                      <YAxis stroke="#9AA9BF" fontSize={11} allowDecimals={false} />
                      <Tooltip
                        contentStyle={{ backgroundColor: "#0D1525", borderColor: "#1E2D45", fontSize: 12 }}
                      />
                      <Area type="monotone" dataKey="apk" stackId="1" stroke="#3478F6" fill="#3478F6" fillOpacity={0.35} name="APK" />
                      <Area type="monotone" dataKey="website" stackId="1" stroke="#25C9E8" fill="#25C9E8" fillOpacity={0.35} name="Website" />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </SurfaceCard>

            {/* 2. APK vs Website Analyses */}
            <SurfaceCard className="p-5">
              <div className="mb-4">
                <h2 className="text-sm font-semibold text-[#F5F7FC]">APK vs Website Analyses</h2>
                <p className="text-xs text-[#9AA9BF]">Breakdown by submitted sample modality</p>
              </div>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={summary.sample_type_breakdown}>
                    <CartesianGrid stroke="#1E2D45" strokeDasharray="3 3" />
                    <XAxis dataKey="name" stroke="#9AA9BF" fontSize={11} />
                    <YAxis stroke="#9AA9BF" fontSize={11} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{ backgroundColor: "#0D1525", borderColor: "#1E2D45", fontSize: 12 }}
                    />
                    <Bar dataKey="count" radius={[6, 6, 0, 0]} name="Investigations">
                      {summary.sample_type_breakdown.map((entry, idx) => (
                        <Cell key={entry.name} fill={idx === 0 ? "#3478F6" : "#25C9E8"} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </SurfaceCard>

            {/* 3. Risk Classification Distribution */}
            <SurfaceCard className="p-5">
              <div className="mb-4">
                <h2 className="text-sm font-semibold text-[#F5F7FC]">Risk Classification Distribution</h2>
                <p className="text-xs text-[#9AA9BF]">Evidence-backed assessment categories</p>
              </div>
              <div className="h-56 w-full flex items-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={summary.risk_distribution}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={78}
                      paddingAngle={3}
                    >
                      {summary.risk_distribution.map((entry) => (
                        <Cell key={entry.key} fill={RISK_COLORS[entry.key] || "#9AA9BF"} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: "#0D1525", borderColor: "#1E2D45", fontSize: 12 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-2 pr-4 text-xs shrink-0">
                  {summary.risk_distribution.map((r) => (
                    <div key={r.key} className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: RISK_COLORS[r.key] || "#9AA9BF" }}
                      />
                      <span className="text-[#9AA9BF]">{r.name}:</span>
                      <span className="font-semibold text-[#F5F7FC]">{r.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </SurfaceCard>

            {/* 4. Historical Relationship Activity */}
            <SurfaceCard className="p-5">
              <div className="mb-4">
                <h2 className="text-sm font-semibold text-[#F5F7FC]">Historical Relationship Activity</h2>
                <p className="text-xs text-[#9AA9BF]">Cross-case matches and Hindsight memory operations</p>
              </div>
              <div className="h-56 w-full">
                {summary.relationship_activity.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-xs text-[#9AA9BF]">
                    No historical relationship events recorded yet.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={summary.relationship_activity}>
                      <CartesianGrid stroke="#1E2D45" strokeDasharray="3 3" />
                      <XAxis dataKey="date" stroke="#9AA9BF" fontSize={11} />
                      <YAxis stroke="#9AA9BF" fontSize={11} allowDecimals={false} />
                      <Tooltip
                        contentStyle={{ backgroundColor: "#0D1525", borderColor: "#1E2D45", fontSize: 12 }}
                      />
                      <Bar dataKey="matches" fill="#25C9E8" radius={[4, 4, 0, 0]} name="Historical Matches" />
                      <Bar dataKey="memory_ops" fill="#20C997" radius={[4, 4, 0, 0]} name="Memory Ops" />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </SurfaceCard>
          </div>

          {/* Recent Investigations Table */}
          <SurfaceCard className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#1E2D45] px-5 py-4">
              <div>
                <h2 className="text-sm font-semibold text-[#F5F7FC]">Recent Investigations</h2>
                <p className="text-xs text-[#9AA9BF]">Latest analyzed APK and URL submissions</p>
              </div>
              <Link
                href="/app/history"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#25C9E8] hover:underline"
              >
                View All <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {summary.recent_investigations.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-sm font-medium text-[#F5F7FC]">No investigations found</p>
                <p className="mt-1 text-xs text-[#9AA9BF]">
                  Upload a demonstration APK or analyze a URL to begin populating threat intelligence.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#1E2D45] bg-[#0D1525] text-[#9AA9BF]">
                    <tr>
                      <th className="px-4 py-3 font-medium">Case ID</th>
                      <th className="px-4 py-3 font-medium">Sample / Domain</th>
                      <th className="px-4 py-3 font-medium">Type</th>
                      <th className="px-4 py-3 font-medium">Date</th>
                      <th className="px-4 py-3 font-medium">Risk Assessment</th>
                      <th className="px-4 py-3 font-medium">Memory Status</th>
                      <th className="px-4 py-3 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1E2D45]">
                    {summary.recent_investigations.map((item) => (
                      <tr key={item.case_id} className="hover:bg-[#162339]/50">
                        <td className="px-4 py-3 font-mono font-semibold text-[#25C9E8]">
                          {item.case_id}
                        </td>
                        <td className="max-w-xs truncate px-4 py-3 font-medium text-[#F5F7FC]">
                          {item.sample_name}
                        </td>
                        <td className="px-4 py-3">
                          <SampleTypeBadge type={item.sample_type} />
                        </td>
                        <td className="px-4 py-3 font-mono text-[#9AA9BF]">
                          {item.created_at.slice(0, 10)}
                        </td>
                        <td className="px-4 py-3">
                          <RiskBadge classification={item.classification} />
                        </td>
                        <td className="px-4 py-3">
                          <MemoryStatusBadge status={item.memory_status} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link
                            href={`/app/reports/${item.case_id}`}
                            className="inline-flex items-center gap-1 rounded-md border border-[#1E2D45] bg-[#0D1525] px-2.5 py-1 text-xs font-medium text-[#F5F7FC] hover:border-[#3478F6]"
                          >
                            View Report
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
      )}
    </AppShell>
  );
}
