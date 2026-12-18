import React from "react";
import Link from "next/link";
import { ArrowRight, ShieldAlert } from "lucide-react";
import { PublicNavbar } from "@/components/PublicNavbar";
import { PublicFooter } from "@/components/PublicFooter";
import { HeroIntelligenceGraphic } from "@/components/HeroIntelligenceGraphic";
import {
  FeaturesSection,
  HowItWorksSection,
  ImpactSection,
  TechnologySection,
} from "@/components/LandingSections";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#080D19]">
      <PublicNavbar />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-[#1E2D45] bg-aegix-grid py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#3478F6]/35 bg-[#111C2E] px-3 py-1 text-xs font-medium text-[#25C9E8]">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  AEGIX · Threat Intelligence That Remembers
                </div>

                <h1 className="mt-5 text-3xl font-bold tracking-tight text-[#F5F7FC] sm:text-5xl sm:leading-[1.12]">
                  Cyber Threat Intelligence That Never Forgets.
                </h1>

                <p className="mt-5 text-base leading-relaxed text-[#9AA9BF] sm:text-lg">
                  Investigate Android applications and suspicious websites with AI-powered analysis
                  and persistent threat intelligence. AEGIX connects today&apos;s evidence with
                  yesterday&apos;s investigations to deliver more contextual security insights.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3.5">
                  <Link
                    href="/app/apk"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#3478F6] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#2968DE]"
                  >
                    Start Investigation
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/app"
                    className="inline-flex items-center gap-2 rounded-lg border border-[#1E2D45] bg-[#111C2E] px-5 py-3 text-sm font-semibold text-[#F5F7FC] transition hover:border-[#25C9E8]/50 hover:bg-[#162339]"
                  >
                    Explore Platform
                  </Link>
                </div>

                <div className="mt-8 grid grid-cols-3 gap-4 border-t border-[#1E2D45] pt-6">
                  <div>
                    <div className="font-mono text-xs uppercase text-[#9AA9BF]">Static APK</div>
                    <div className="mt-1 text-sm font-semibold text-[#F5F7FC]">Zero Execution</div>
                  </div>
                  <div>
                    <div className="font-mono text-xs uppercase text-[#9AA9BF]">URL Safety</div>
                    <div className="mt-1 text-sm font-semibold text-[#F5F7FC]">SSRF Protected</div>
                  </div>
                  <div>
                    <div className="font-mono text-xs uppercase text-[#9AA9BF]">Memory Engine</div>
                    <div className="mt-1 text-sm font-semibold text-[#25C9E8]">Hindsight Ready</div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6">
                <HeroIntelligenceGraphic />
              </div>
            </div>
          </div>
        </section>

        <FeaturesSection />
        <HowItWorksSection />
        <TechnologySection />
        <ImpactSection />
      </main>

      <PublicFooter />
    </div>
  );
}
