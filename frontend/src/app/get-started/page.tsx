import React from "react";
import Link from "next/link";
import { ArrowRight, Brain, Globe, Smartphone } from "lucide-react";
import { PublicNavbar } from "@/components/PublicNavbar";
import { PublicFooter } from "@/components/PublicFooter";

export default function GetStartedPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#080D19]">
      <PublicNavbar />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-14 sm:px-6 lg:px-8">
        <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#25C9E8]">
          Quick Start
        </span>
        <h1 className="mt-2 text-3xl font-bold text-[#F5F7FC]">
          Start Investigating with AEGIX
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-[#9AA9BF] sm:text-base">
          Choose an analysis entry point below to enter the AEGIX prototype workspace. Every
          investigation automatically checks historical Hindsight memory before retaining new findings.
        </p>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          <Link
            href="/app/apk"
            className="group rounded-xl border border-[#1E2D45] bg-[#111C2E] p-6 transition hover:border-[#3478F6]"
          >
            <Smartphone className="h-6 w-6 text-[#3478F6]" />
            <h2 className="mt-4 text-base font-semibold text-[#F5F7FC]">Analyze Android APK</h2>
            <p className="mt-2 text-xs leading-relaxed text-[#9AA9BF]">
              Upload an .apk file or launch a synthetic demonstration APK through Androguard static
              inspection.
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#25C9E8]">
              Open APK Workspace <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>

          <Link
            href="/app/website"
            className="group rounded-xl border border-[#1E2D45] bg-[#111C2E] p-6 transition hover:border-[#25C9E8]"
          >
            <Globe className="h-6 w-6 text-[#25C9E8]" />
            <h2 className="mt-4 text-base font-semibold text-[#F5F7FC]">Investigate URL</h2>
            <p className="mt-2 text-xs leading-relaxed text-[#9AA9BF]">
              Inspect domain structure, punycode, brand impersonation patterns, and historical case
              links safely.
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#25C9E8]">
              Open URL Workspace <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>

          <Link
            href="/app/memory"
            className="group rounded-xl border border-[#1E2D45] bg-[#111C2E] p-6 transition hover:border-[#20C997]"
          >
            <Brain className="h-6 w-6 text-[#20C997]" />
            <h2 className="mt-4 text-base font-semibold text-[#F5F7FC]">Explore Hindsight Memory</h2>
            <p className="mt-2 text-xs leading-relaxed text-[#9AA9BF]">
              Inspect live or demo bank status, timeline operations, and run direct Recall and
              Reflect queries.
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#25C9E8]">
              Open Memory Console <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
