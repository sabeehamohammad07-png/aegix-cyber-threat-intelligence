import React from "react";
import Link from "next/link";
import { AegixLogo } from "@/components/AegixLogo";

export function PublicFooter() {
  return (
    <footer className="border-t border-[#1E2D45] bg-[#080D19] py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <AegixLogo size="md" showTagline />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#9AA9BF]">
              AEGIX — AI-Driven Cyber Threat Intelligence &amp; Persistent Memory System.
              Investigate Today. Remember Tomorrow. Detect Smarter.
            </p>
            <p className="mt-3 text-xs text-[#9AA9BF]/80">
              Prototype security intelligence platform combining static Android APK analysis,
              SSRF-guarded URL inspection, and Hindsight persistent memory.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#F5F7FC]">
              Platform
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[#9AA9BF]">
              <li><Link href="/features" className="hover:text-[#25C9E8]">Features</Link></li>
              <li><Link href="/how-it-works" className="hover:text-[#25C9E8]">How It Works</Link></li>
              <li><Link href="/technology" className="hover:text-[#25C9E8]">Technology Stack</Link></li>
              <li><Link href="/app" className="hover:text-[#25C9E8]">Application Workspace</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#F5F7FC]">
              Resources
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[#9AA9BF]">
              <li><Link href="/about" className="hover:text-[#25C9E8]">About AEGIX</Link></li>
              <li><Link href="/contact" className="hover:text-[#25C9E8]">Contact &amp; Project Info</Link></li>
              <li><Link href="/get-started" className="hover:text-[#25C9E8]">Get Started</Link></li>
              <li>
                <a
                  href="https://hindsight.vectorize.io/"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[#25C9E8]"
                >
                  Hindsight Memory Docs
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-[#1E2D45] pt-6 text-xs text-[#9AA9BF] sm:flex-row sm:items-center">
          <span>&copy; {new Date().getFullYear()} AEGIX Threat Intelligence Prototype. All rights reserved.</span>
          <span>Built with Next.js, FastAPI, Androguard, Hindsight &amp; Groq</span>
        </div>
      </div>
    </footer>
  );
}
