import React from "react";
import Link from "next/link";
import { Mail, Terminal, BookOpen } from "lucide-react";
import { PublicNavbar } from "@/components/PublicNavbar";
import { PublicFooter } from "@/components/PublicFooter";

export default function ContactPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#080D19]">
      <PublicNavbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-14 sm:px-6 lg:px-8">
        <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#25C9E8]">
          Project Information
        </span>
        <h1 className="mt-2 text-3xl font-bold text-[#F5F7FC]">
          Contact &amp; Technical Documentation
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-[#9AA9BF] sm:text-base">
          AEGIX is an engineering prototype demonstrating persistent AI memory in cybersecurity
          triage workflows. Review the API specification, deployment architecture, or launch the
          interactive workspace directly.
        </p>

        <div className="mt-8 grid gap-5 sm:grid-cols-3">
          <div className="rounded-xl border border-[#1E2D45] bg-[#111C2E] p-5">
            <Terminal className="h-5 w-5 text-[#25C9E8]" />
            <h2 className="mt-3 text-sm font-semibold text-[#F5F7FC]">API Reference</h2>
            <p className="mt-1.5 text-xs text-[#9AA9BF]">
              FastAPI OpenAPI Swagger UI is served at <code className="text-[#25C9E8]">/api/docs</code> on
              the configured backend server.
            </p>
          </div>
          <div className="rounded-xl border border-[#1E2D45] bg-[#111C2E] p-5">
            <BookOpen className="h-5 w-5 text-[#3478F6]" />
            <h2 className="mt-3 text-sm font-semibold text-[#F5F7FC]">Hindsight Memory</h2>
            <p className="mt-1.5 text-xs text-[#9AA9BF]">
              Built against the official Vectorize Hindsight SDK and REST specification for bank{" "}
              <code className="text-[#25C9E8]">aegix-threat-intelligence</code>.
            </p>
          </div>
          <div className="rounded-xl border border-[#1E2D45] bg-[#111C2E] p-5">
            <Mail className="h-5 w-5 text-[#20C997]" />
            <h2 className="mt-3 text-sm font-semibold text-[#F5F7FC]">Workspace Access</h2>
            <p className="mt-1.5 text-xs text-[#9AA9BF]">
              No login wall blocks evaluation. Explore all modules directly in the{" "}
              <Link href="/app" className="text-[#25C9E8] underline">
                AEGIX Workspace
              </Link>
              .
            </p>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
