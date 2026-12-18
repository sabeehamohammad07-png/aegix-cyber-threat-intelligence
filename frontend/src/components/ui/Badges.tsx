import React from "react";
import { AlertTriangle, Brain, CheckCircle2, Globe, HelpCircle, ShieldAlert, Smartphone } from "lucide-react";
import type { EvidenceProvenance, MemoryStatus, RiskClassification, SampleType } from "@/types/aegix";

export function RiskBadge({ classification }: { classification: RiskClassification }) {
  const styles: Record<RiskClassification, { label: string; cls: string; Icon: React.ElementType }> = {
    high_risk: {
      label: "High Risk",
      cls: "bg-[#F05252]/15 text-[#F05252] border-[#F05252]/35",
      Icon: ShieldAlert,
    },
    suspicious: {
      label: "Suspicious",
      cls: "bg-[#F4B942]/15 text-[#F4B942] border-[#F4B942]/35",
      Icon: AlertTriangle,
    },
    benign_indicators: {
      label: "Benign Indicators",
      cls: "bg-[#20C997]/15 text-[#20C997] border-[#20C997]/35",
      Icon: CheckCircle2,
    },
    inconclusive: {
      label: "Inconclusive",
      cls: "bg-[#9AA9BF]/15 text-[#9AA9BF] border-[#9AA9BF]/35",
      Icon: HelpCircle,
    },
  };
  const { label, cls, Icon } = styles[classification] || styles.inconclusive;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}>
      <Icon className="h-3.5 w-3.5" />
      {label}
    </span>
  );
}

export function SampleTypeBadge({ type }: { type: SampleType }) {
  const isApk = type === "apk";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium ${
        isApk
          ? "border-[#3478F6]/30 bg-[#3478F6]/10 text-[#3478F6]"
          : "border-[#25C9E8]/30 bg-[#25C9E8]/10 text-[#25C9E8]"
      }`}
    >
      {isApk ? <Smartphone className="h-3.5 w-3.5" /> : <Globe className="h-3.5 w-3.5" />}
      {isApk ? "Android APK" : "Website / URL"}
    </span>
  );
}

export function MemoryStatusBadge({ status }: { status: MemoryStatus }) {
  const map: Record<MemoryStatus, { label: string; cls: string }> = {
    retained: { label: "Hindsight Retained", cls: "border-[#20C997]/35 bg-[#20C997]/10 text-[#20C997]" },
    demo_retained: { label: "Demo Memory", cls: "border-[#F4B942]/35 bg-[#F4B942]/10 text-[#F4B942]" },
    pending: { label: "Pending", cls: "border-[#3478F6]/35 bg-[#3478F6]/10 text-[#3478F6]" },
    unavailable: { label: "Memory Offline", cls: "border-[#F05252]/35 bg-[#F05252]/10 text-[#F05252]" },
  };
  const cfg = map[status] || map.pending;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cfg.cls}`}>
      <Brain className="h-3 w-3" />
      {cfg.label}
    </span>
  );
}

export function ProvenanceBadge({ provenance }: { provenance: EvidenceProvenance }) {
  const map: Record<EvidenceProvenance, { label: string; cls: string }> = {
    directly_observed: { label: "Observed Fact", cls: "border-[#25C9E8]/30 bg-[#25C9E8]/10 text-[#25C9E8]" },
    historical_observation: { label: "Historical Observation", cls: "border-[#3478F6]/30 bg-[#3478F6]/10 text-[#3478F6]" },
    ai_interpretation: { label: "AI Interpretation", cls: "border-[#F4B942]/30 bg-[#F4B942]/10 text-[#F4B942]" },
    unverified_hypothesis: { label: "Unverified Hypothesis", cls: "border-[#9AA9BF]/30 bg-[#9AA9BF]/10 text-[#9AA9BF]" },
  };
  const cfg = map[provenance] || map.directly_observed;
  return (
    <span className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium ${cfg.cls}`}>
      {cfg.label}
    </span>
  );
}

export function DemoBanner({
  title = "DEMO DATA & PROTOTYPE MODE",
  message,
}: {
  title?: string;
  message: string;
}) {
  return (
    <div className="no-print flex items-start gap-3 rounded-xl border border-[#F4B942]/35 bg-[#F4B942]/10 px-4 py-3 text-xs text-[#F5F7FC]">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F4B942]" />
      <div>
        <span className="font-semibold tracking-wide text-[#F4B942]">{title}: </span>
        <span className="text-[#F5F7FC]/90">{message}</span>
      </div>
    </div>
  );
}

export function SurfaceCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-xl border border-[#1E2D45] bg-[#111C2E] shadow-panel ${className}`}
    >
      {children}
    </div>
  );
}
