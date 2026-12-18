import React from "react";
import Link from "next/link";
import { ArrowRight, Brain, Lock, ShieldCheck } from "lucide-react";
import { PublicNavbar } from "@/components/PublicNavbar";
import { PublicFooter } from "@/components/PublicFooter";

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#080D19]">
      <PublicNavbar />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-14 sm:px-6 lg:px-8">
        <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#25C9E8]">
          About AEGIX
        </span>
        <h1 className="mt-2 text-3xl font-bold text-[#F5F7FC] sm:text-4xl">
          AI-Driven Cyber Threat Intelligence &amp; Persistent Memory System
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[#9AA9BF]">
          AEGIX was designed to solve a structural blind spot in traditional threat triage: most
          scanners evaluate Android APKs and suspicious URLs in isolation, forgetting yesterday&apos;s
          findings as soon as a browser tab closes. By pairing static cybersecurity analysis with
          Hindsight persistent memory, AEGIX turns isolated indicators into cumulative institutional
          intelligence.
        </p>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          <div className="rounded-xl border border-[#1E2D45] bg-[#111C2E] p-5">
            <Brain className="h-5 w-5 text-[#25C9E8]" />
            <h2 className="mt-3 text-base font-semibold text-[#F5F7FC]">Not Just a Chatbot</h2>
            <p className="mt-2 text-sm text-[#9AA9BF]">
              Structured pipelines extract verifiable artifacts before Hindsight recall, reflection,
              and retention run.
            </p>
          </div>
          <div className="rounded-xl border border-[#1E2D45] bg-[#111C2E] p-5">
            <Lock className="h-5 w-5 text-[#3478F6]" />
            <h2 className="mt-3 text-base font-semibold text-[#F5F7FC]">Safety by Design</h2>
            <p className="mt-2 text-sm text-[#9AA9BF]">
              Zero APK execution, strict file validation, and SSRF protection against private and
              cloud metadata endpoints.
            </p>
          </div>
          <div className="rounded-xl border border-[#1E2D45] bg-[#111C2E] p-5">
            <ShieldCheck className="h-5 w-5 text-[#20C997]" />
            <h2 className="mt-3 text-base font-semibold text-[#F5F7FC]">Honest Provenance</h2>
            <p className="mt-2 text-sm text-[#9AA9BF]">
              Directly observed facts, historical memories, AI interpretations, and demonstration data
              are always clearly distinguished.
            </p>
          </div>
        </div>

        <div className="mt-10">
          <Link
            href="/app"
            className="inline-flex items-center gap-2 rounded-lg bg-[#3478F6] px-5 py-3 text-sm font-semibold text-white hover:bg-[#2968DE]"
          >
            Open Prototype Workspace
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
