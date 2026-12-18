"use client";

import React from "react";
import { motion } from "framer-motion";
import { Brain, FileText, Globe, Network, Shield, Smartphone } from "lucide-react";

export function HeroIntelligenceGraphic() {
  return (
    <div className="relative rounded-2xl border border-[#1E2D45] bg-[#0D1525]/95 p-5 shadow-panel sm:p-6">
      <div className="mb-4 flex items-center justify-between border-b border-[#1E2D45] pb-3">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#20C997]" />
          <span className="font-mono text-xs uppercase tracking-wider text-[#9AA9BF]">
            AEGIX Memory Correlation Topology
          </span>
        </div>
        <span className="rounded border border-[#25C9E8]/30 bg-[#25C9E8]/10 px-2 py-0.5 font-mono text-[10px] text-[#25C9E8]">
          RETAIN · RECALL · REFLECT
        </span>
      </div>

      {/* SVG connection lines behind interactive cards */}
      <div className="relative grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-center">
        {/* Left: Input Analysis Nodes */}
        <div className="space-y-3">
          <motion.div
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4 }}
            className="rounded-xl border border-[#3478F6]/35 bg-[#111C2E] p-3.5"
          >
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#3478F6]/15 text-[#3478F6]">
                <Smartphone className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-semibold text-[#F5F7FC]">APK Static Node</div>
                <div className="font-mono text-[11px] text-[#9AA9BF]">Androguard Inspector</div>
              </div>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              <span className="rounded bg-[#080D19] px-1.5 py-0.5 font-mono text-[10px] text-[#25C9E8]">
                SHA-256
              </span>
              <span className="rounded bg-[#080D19] px-1.5 py-0.5 font-mono text-[10px] text-[#F4B942]">
                Permissions
              </span>
              <span className="rounded bg-[#080D19] px-1.5 py-0.5 font-mono text-[10px] text-[#9AA9BF]">
                URLs
              </span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="rounded-xl border border-[#25C9E8]/35 bg-[#111C2E] p-3.5"
          >
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#25C9E8]/15 text-[#25C9E8]">
                <Globe className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-semibold text-[#F5F7FC]">Website / URL Node</div>
                <div className="font-mono text-[11px] text-[#9AA9BF]">SSRF-Guarded Engine</div>
              </div>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              <span className="rounded bg-[#080D19] px-1.5 py-0.5 font-mono text-[10px] text-[#25C9E8]">
                Domain
              </span>
              <span className="rounded bg-[#080D19] px-1.5 py-0.5 font-mono text-[10px] text-[#F4B942]">
                Punycode
              </span>
              <span className="rounded bg-[#080D19] px-1.5 py-0.5 font-mono text-[10px] text-[#9AA9BF]">
                TLS
              </span>
            </div>
          </motion.div>
        </div>

        {/* Center: AEGIX Intelligence & Hindsight Core */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45, delay: 0.15 }}
          className="relative flex flex-col items-center rounded-2xl border border-[#3478F6]/50 bg-[#111C2E] p-4 text-center"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#25C9E8]/40 bg-[#080D19] text-[#25C9E8]">
            <Shield className="h-6 w-6" />
          </div>
          <div className="mt-2.5 text-sm font-bold tracking-wide text-[#F5F7FC]">
            AEGIX Core Engine
          </div>
          <div className="mt-1 text-[11px] text-[#9AA9BF]">
            Correlates current indicators with retained cases
          </div>

          <div className="mt-3 w-full rounded-lg border border-[#20C997]/30 bg-[#080D19] p-2.5 text-left">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#20C997]">
              <Brain className="h-3.5 w-3.5" />
              Hindsight Memory Bank
            </div>
            <div className="mt-1 font-mono text-[10px] text-[#9AA9BF]">
              bank: aegix-threat-intelligence
            </div>
          </div>
        </motion.div>

        {/* Right: Output Evidence & Historical Cases */}
        <div className="space-y-3">
          <motion.div
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}
            className="rounded-xl border border-[#1E2D45] bg-[#111C2E] p-3.5"
          >
            <div className="flex items-center gap-2">
              <Network className="h-4 w-4 text-[#25C9E8]" />
              <span className="text-xs font-semibold text-[#F5F7FC]">Historical Overlap</span>
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-[#9AA9BF]">
              Shared certificate, domain, or IP surfaces across prior APK and URL cases.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, delay: 0.28 }}
            className="rounded-xl border border-[#1E2D45] bg-[#111C2E] p-3.5"
          >
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-[#20C997]" />
              <span className="text-xs font-semibold text-[#F5F7FC]">Explainable Report</span>
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-[#9AA9BF]">
              Observed facts separated from historical context and AI reasoning.
            </p>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
