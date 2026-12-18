import React from "react";
import {
  Brain,
  CheckCircle2,
  Cpu,
  Database,
  FileSearch,
  Globe,
  Layers,
  Network,
  ShieldCheck,
  Smartphone,
} from "lucide-react";

const FEATURES = [
  {
    title: "APK Threat Analysis",
    description:
      "Non-executing static Android APK inspection using Androguard to extract package metadata, permissions, certificates, embedded URLs, and suspicious patterns.",
    icon: Smartphone,
    accent: "text-[#3478F6] bg-[#3478F6]/15",
  },
  {
    title: "Website Threat Detection",
    description:
      "SSRF-guarded URL and domain inspection checking punycode, IP-based hosts, misleading characters, brand impersonation lures, and bounded TLS/redirect signals.",
    icon: Globe,
    accent: "text-[#25C9E8] bg-[#25C9E8]/15",
  },
  {
    title: "Persistent Hindsight Memory",
    description:
      "Retains normalized investigation evidence in a dedicated Hindsight bank, recalls matching historical observations, and reflects on evolving threat patterns.",
    icon: Brain,
    accent: "text-[#20C997] bg-[#20C997]/15",
  },
  {
    title: "Cross-Sample Intelligence",
    description:
      "Connects Android APKs and suspicious websites through shared domains, IP indicators, signing certificates, and recurring behavioral cues in an interactive graph.",
    icon: Network,
    accent: "text-[#3478F6] bg-[#3478F6]/15",
  },
  {
    title: "AI-Powered Investigation",
    description:
      "Groq-supported structured reasoning synthesizes similarities, differences, and remaining uncertainty strictly from observed and retrieved evidence.",
    icon: Cpu,
    accent: "text-[#25C9E8] bg-[#25C9E8]/15",
  },
  {
    title: "Evidence-Based Reports",
    description:
      "Every case generates a structured 11-section technical report separating directly observed facts, historical matches, AI interpretations, and unverified hypotheses.",
    icon: FileSearch,
    accent: "text-[#F4B942] bg-[#F4B942]/15",
  },
];

const WORKFLOW_STEPS = [
  { step: "01", title: "Submit an APK or Website URL", detail: "Upload an Android .apk package or enter a suspicious URL with strict client and backend validation." },
  { step: "02", title: "Extract Technical Indicators", detail: "Run safe static Androguard inspection or SSRF-protected URL parsing to normalize hashes, domains, IPs, certs, and patterns." },
  { step: "03", title: "Retrieve Historical Intelligence", detail: "Query the Hindsight memory bank (recall) for prior investigations sharing domains, certificates, or indicator patterns." },
  { step: "04", title: "Correlate Across Samples", detail: "Link current APK and website evidence with previous cases in the Shared Threat Intelligence Engine." },
  { step: "05", title: "Generate Explainable Assessment", detail: "Combine Hindsight reflect and structured AI reasoning to explain evidence, confidence, and limitations." },
  { step: "06", title: "Retain Findings for Tomorrow", detail: "Commit normalized indicators and analyst feedback back to Hindsight so every future investigation starts smarter." },
];

const TECH_STACK = [
  { name: "Next.js & React", role: "App Router Frontend & Interactive Workspace", status: "Built-in" },
  { name: "TypeScript & Tailwind", role: "Strongly-Typed Responsive Security UI", status: "Built-in" },
  { name: "Python & FastAPI", role: "Modular Async Analysis REST API", status: "Built-in" },
  { name: "Androguard", role: "Non-Executing Static APK & DEX Inspection", status: "Built-in" },
  { name: "Hindsight", role: "Retain / Recall / Reflect Persistent Memory", status: "Configurable Live / Demo" },
  { name: "Groq LLM", role: "Structured Evidence-Grounded Reasoning", status: "Optional Env Config" },
  { name: "SQLite / PostgreSQL", role: "Persistent Investigation & Operation Storage", status: "Built-in" },
  { name: "Vercel + Python Host", role: "Split Production Frontend & Backend Hosting", status: "Deployment Ready" },
];

export function FeaturesSection() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#25C9E8]">
          Core Capabilities
        </span>
        <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#F5F7FC] sm:text-3xl">
          Built for Connected Threat Investigations
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[#9AA9BF] sm:text-base">
          AEGIX moves beyond isolated one-off scans by combining static APK inspection, safe URL
          analysis, and Hindsight persistent memory.
        </p>
      </div>

      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="rounded-xl border border-[#1E2D45] bg-[#111C2E] p-6 transition hover:border-[#3478F6]/50"
            >
              <div className={`inline-flex h-10 w-10 items-center justify-center rounded-lg ${item.accent}`}>
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-[#F5F7FC]">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#9AA9BF]">{item.description}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function HowItWorksSection() {
  return (
    <section className="border-y border-[#1E2D45] bg-[#0D1525] py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#25C9E8]">
            Investigation Pipeline
          </span>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#F5F7FC] sm:text-3xl">
            How AEGIX Works
          </h2>
          <p className="mt-3 text-sm text-[#9AA9BF] sm:text-base">
            Every investigation follows a transparent six-stage evidence and persistent-memory lifecycle.
          </p>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {WORKFLOW_STEPS.map((s) => (
            <div
              key={s.step}
              className="rounded-xl border border-[#1E2D45] bg-[#111C2E] p-5"
            >
              <div className="font-mono text-xs font-bold text-[#25C9E8]">STEP {s.step}</div>
              <h3 className="mt-2 text-base font-semibold text-[#F5F7FC]">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#9AA9BF]">{s.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function TechnologySection() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#25C9E8]">
          Architecture &amp; Stack
        </span>
        <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#F5F7FC] sm:text-3xl">
          Modern Security Engineering Stack
        </h2>
        <p className="mt-3 text-sm text-[#9AA9BF] sm:text-base">
          Split-architecture design keeps Next.js fast on Vercel while running Python static malware
          analysis and Hindsight memory operations in a dedicated FastAPI service.
        </p>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {TECH_STACK.map((t) => (
          <div
            key={t.name}
            className="flex flex-col justify-between rounded-xl border border-[#1E2D45] bg-[#111C2E] p-5"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <Layers className="h-4 w-4 text-[#3478F6]" />
                <span className="rounded bg-[#080D19] px-2 py-0.5 font-mono text-[10px] text-[#9AA9BF]">
                  {t.status}
                </span>
              </div>
              <h3 className="mt-3 text-sm font-semibold text-[#F5F7FC]">{t.name}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#9AA9BF]">{t.role}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function ImpactSection() {
  return (
    <section className="border-t border-[#1E2D45] bg-[#0D1525] py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
          <div>
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#20C997]">
              Operational Impact
            </span>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#F5F7FC] sm:text-3xl">
              Investigate Today. Remember Tomorrow. Detect Smarter.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#9AA9BF] sm:text-base">
              Traditional scanners treat every uploaded APK or suspicious link as if nothing came
              before it. Analysts waste hours rediscovering recurring certificates, domain lures, and
              infrastructure overlaps. AEGIX turns every investigation into durable institutional memory.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { icon: Database, title: "Institutional Recall", desc: "Preserve indicators and analyst feedback across weeks and campaigns." },
              { icon: ShieldCheck, title: "Grounded Reasoning", desc: "Distinguish observed facts from historical context and unverified hypotheses." },
              { icon: Network, title: "Cross-Channel Visibility", desc: "Bridge mobile APK artifacts with phishing infrastructure URLs." },
              { icon: CheckCircle2, title: "Honest Confidence", desc: "Report uncertainty explicitly instead of overclaiming safety or attribution." },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div key={card.title} className="rounded-xl border border-[#1E2D45] bg-[#111C2E] p-4">
                  <Icon className="h-5 w-5 text-[#25C9E8]" />
                  <h3 className="mt-2.5 text-sm font-semibold text-[#F5F7FC]">{card.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#9AA9BF]">{card.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
