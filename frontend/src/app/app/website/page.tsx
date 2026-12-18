"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertCircle,
  FileText,
  Globe,
  Loader2,
  Lock,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  DemoBanner,
  MemoryStatusBadge,
  ProvenanceBadge,
  RiskBadge,
  SurfaceCard,
} from "@/components/ui/Badges";
import { submitUrlAnalysis } from "@/services/api";
import type { InvestigationRecord } from "@/types/aegix";

const urlFormSchema = z.object({
  url: z
    .string()
    .trim()
    .min(4, "Enter a valid URL (e.g., https://support-securebank.test/verify-session)")
    .max(2048, "URL exceeds maximum allowed length"),
  perform_network_checks: z.boolean(),
  analyst_note: z.string().max(1000).optional(),
});

type UrlFormValues = z.infer<typeof urlFormSchema>;

const EXAMPLE_URLS = [
  {
    label: "Suspicious Brand Lure (.test)",
    url: "https://support-securebank.test/verify-session",
  },
  {
    label: "Punycode Homograph (.test)",
    url: "https://xn--paypl-secure-9za.test/login/confirm",
  },
  {
    label: "Benign Docs Example (.test)",
    url: "https://docs-portal-example.test/changelog",
  },
  {
    label: "Test SSRF Guard (Blocked)",
    url: "http://169.254.169.254/latest/meta-data/",
  },
];

function WebsiteAnalysisContent() {
  const searchParams = useSearchParams();
  const initialUrl = searchParams.get("url") || "";
  const [result, setResult] = useState<InvestigationRecord | null>(null);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<UrlFormValues>({
    resolver: zodResolver(urlFormSchema),
    defaultValues: {
      url: initialUrl,
      perform_network_checks: false,
      analyst_note: "",
    },
  });

  useEffect(() => {
    if (initialUrl) {
      setValue("url", initialUrl);
    }
  }, [initialUrl, setValue]);

  const onSubmit = async (values: UrlFormValues) => {
    setError(null);
    setResult(null);
    try {
      const data = await submitUrlAnalysis({
        url: values.url,
        perform_network_checks: values.perform_network_checks,
        analyst_note: values.analyst_note || undefined,
      });
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "URL analysis failed.");
    }
  };

  return (
    <AppShell
      title="Website & URL Threat Analysis"
      subtitle="SSRF-protected structural inspection, impersonation heuristics, and Hindsight memory correlation."
    >
      <div className="space-y-6">
        <DemoBanner
          title="SSRF PROTECTION & UNCERTAINTY POLICY"
          message="Loopback, private RFC 1918 networks, link-local, and cloud metadata IPs (169.254.169.254) are strictly blocked. Absence of detected URL anomalies never guarantees a website is safe."
        />

        <div className="grid gap-6 lg:grid-cols-12">
          <SurfaceCard className="p-6 lg:col-span-5">
            <div className="flex items-center gap-2.5">
              <Globe className="h-5 w-5 text-[#25C9E8]" />
              <h2 className="text-base font-semibold text-[#F5F7FC]">Submit URL for Investigation</h2>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-4">
              <div>
                <label htmlFor="url-input" className="block text-xs font-medium text-[#9AA9BF]">
                  Target URL
                </label>
                <input
                  id="url-input"
                  type="text"
                  placeholder="https://example.test/login"
                  {...register("url")}
                  className="mt-1.5 w-full rounded-lg border border-[#1E2D45] bg-[#0D1525] px-3.5 py-2.5 font-mono text-xs text-[#F5F7FC] placeholder-[#9AA9BF]/60 focus:border-[#25C9E8] focus:outline-none"
                />
                {errors.url && (
                  <p className="mt-1 text-xs text-[#F05252]">{errors.url.message}</p>
                )}
              </div>

              <label className="flex items-start gap-2.5 rounded-lg border border-[#1E2D45] bg-[#0D1525] p-3 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  {...register("perform_network_checks")}
                  className="mt-0.5 rounded border-[#1E2D45] bg-[#111C2E]"
                />
                <div>
                  <span className="font-medium text-[#F5F7FC]">
                    Optional Safe DNS &amp; TLS Header Check
                  </span>
                  <p className="mt-0.5 text-[11px] text-[#9AA9BF]">
                    Resolves public DNS &amp; checks TLS issuer with SSRF blocking. Automatically skipped
                    for RFC 2606 <code>.test</code> domains.
                  </p>
                </div>
              </label>

              <div>
                <label htmlFor="analyst-note" className="block text-xs font-medium text-[#9AA9BF]">
                  Analyst Context Note (Optional)
                </label>
                <textarea
                  id="analyst-note"
                  rows={2}
                  placeholder="e.g., Extracted from phishing SMS or APK string table"
                  {...register("analyst_note")}
                  className="mt-1.5 w-full rounded-lg border border-[#1E2D45] bg-[#0D1525] px-3 py-2 text-xs text-[#F5F7FC] placeholder-[#9AA9BF]/60 focus:border-[#25C9E8] focus:outline-none"
                />
              </div>

              {error && (
                <div className="flex items-start gap-2 rounded-lg border border-[#F05252]/40 bg-[#F05252]/10 p-3 text-xs text-[#F05252]">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#3478F6] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2968DE] disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Inspecting URL &amp; Recalling Memory...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4" />
                    Analyze URL
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 border-t border-[#1E2D45] pt-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#9AA9BF]">
                Example Test Inputs
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {EXAMPLE_URLS.map((ex) => (
                  <button
                    key={ex.url}
                    type="button"
                    onClick={() => setValue("url", ex.url, { shouldValidate: true })}
                    className="rounded-md border border-[#1E2D45] bg-[#0D1525] px-2.5 py-1.5 text-[11px] text-[#9AA9BF] hover:border-[#25C9E8]/50 hover:text-[#F5F7FC]"
                  >
                    {ex.label}
                  </button>
                ))}
              </div>
            </div>
          </SurfaceCard>

          <div className="space-y-5 lg:col-span-7">
            {!result && (
              <SurfaceCard className="flex h-full min-h-[320px] flex-col items-center justify-center p-8 text-center">
                <Lock className="h-10 w-10 text-[#25C9E8]/70" />
                <h3 className="mt-3 text-base font-semibold text-[#F5F7FC]">
                  SSRF-Guarded URL Analysis Workspace
                </h3>
                <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#9AA9BF]">
                  Enter a URL or select an example input to examine domain anomalies, punycode,
                  impersonation tokens, and cross-case Hindsight recall.
                </p>
              </SurfaceCard>
            )}

            {result && result.url_metadata && (
              <div className="space-y-5">
                <SurfaceCard className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold text-[#25C9E8]">
                          {result.case_id}
                        </span>
                        <RiskBadge classification={result.classification} />
                        <MemoryStatusBadge status={result.memory_status} />
                      </div>
                      <h3 className="mt-2 break-all font-mono text-sm font-semibold text-[#F5F7FC]">
                        {result.url_metadata.normalized_url}
                      </h3>
                      <p className="mt-1 text-xs text-[#9AA9BF]">
                        Domain: {result.url_metadata.domain} · Mode: {result.url_metadata.inspection_mode}
                      </p>
                    </div>
                    <Link
                      href={`/app/reports/${result.case_id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#3478F6] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#2968DE]"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Full Report
                    </Link>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
                    <div className="rounded-lg bg-[#0D1525] p-3">
                      <div className="text-[#9AA9BF]">IP-Based URL</div>
                      <div className="mt-1 font-semibold text-[#F5F7FC]">
                        {result.url_metadata.is_ip_based ? "Yes" : "No"}
                      </div>
                    </div>
                    <div className="rounded-lg bg-[#0D1525] p-3">
                      <div className="text-[#9AA9BF]">Punycode</div>
                      <div className="mt-1 font-semibold text-[#F5F7FC]">
                        {result.url_metadata.is_punycode ? "Detected" : "No"}
                      </div>
                    </div>
                    <div className="rounded-lg bg-[#0D1525] p-3">
                      <div className="text-[#9AA9BF]">HTTPS Scheme</div>
                      <div className="mt-1 font-semibold text-[#F5F7FC]">
                        {result.url_metadata.scheme === "https" ? "Yes" : "HTTP Only"}
                      </div>
                    </div>
                    <div className="rounded-lg bg-[#0D1525] p-3">
                      <div className="text-[#9AA9BF]">Historical Matches</div>
                      <div className="mt-1 font-bold text-[#20C997]">
                        {result.historical_match_count}
                      </div>
                    </div>
                  </div>
                </SurfaceCard>

                <SurfaceCard className="p-5">
                  <h4 className="text-sm font-semibold text-[#F5F7FC]">
                    Extracted Indicators &amp; Historical Intelligence
                  </h4>
                  <div className="mt-3 space-y-2">
                    {result.indicators.map((ind, idx) => (
                      <div
                        key={`${ind.value}-${idx}`}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#1E2D45] bg-[#0D1525] p-3 text-xs"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-[#111C2E] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#25C9E8]">
                              {ind.type}
                            </span>
                            <span className="font-mono text-[#F5F7FC]">{ind.value}</span>
                          </div>
                          <p className="mt-1 text-[11px] text-[#9AA9BF]">{ind.description}</p>
                        </div>
                        <ProvenanceBadge provenance={ind.provenance} />
                      </div>
                    ))}
                  </div>

                  {result.url_metadata.ssrf_notes.length > 0 && (
                    <div className="mt-4 rounded-lg border border-[#1E2D45] bg-[#0D1525] p-3 text-xs text-[#9AA9BF]">
                      <div className="font-semibold text-[#F5F7FC]">Inspection Notes</div>
                      <ul className="mt-1 list-disc pl-4 space-y-0.5">
                        {result.url_metadata.ssrf_notes.map((n, i) => (
                          <li key={i}>{n}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {result.historical_matches.length > 0 && (
                    <div className="mt-4 space-y-2">
                      <div className="text-xs font-semibold uppercase tracking-wider text-[#20C997]">
                        Related Historical Cases
                      </div>
                      {result.historical_matches.map((m) => (
                        <div
                          key={m.case_id}
                          className="flex items-center justify-between rounded-lg border border-[#20C997]/30 bg-[#20C997]/5 p-3 text-xs"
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
                            View
                          </Link>
                        </div>
                      ))}
                    </div>
                  )}

                  {result.report && (
                    <div className="mt-4 rounded-lg border border-[#3478F6]/30 bg-[#0D1525] p-4">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#25C9E8]">
                        <AlertCircle className="h-4 w-4" />
                        Contextual Reasoning ({result.report.ai_engine})
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#F5F7FC]/90">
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

export default function WebsiteAnalysisPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#080D19]" />}>
      <WebsiteAnalysisContent />
    </Suspense>
  );
}
