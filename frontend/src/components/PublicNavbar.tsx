"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Menu, X } from "lucide-react";
import { AegixLogo } from "@/components/AegixLogo";

const NAV_LINKS = [
  { href: "/features", label: "Features" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/technology", label: "Technology" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function PublicNavbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#1E2D45]/80 bg-[#080D19]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="focus:outline-none">
          <AegixLogo size="md" showTagline />
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-sm font-medium transition-colors ${
                  active ? "text-[#25C9E8]" : "text-[#9AA9BF] hover:text-[#F5F7FC]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Link
            href="/get-started"
            className="rounded-lg border border-[#1E2D45] px-3.5 py-2 text-sm font-medium text-[#F5F7FC] transition hover:border-[#3478F6]/60 hover:bg-[#111C2E]"
          >
            Get Started
          </Link>
          <Link
            href="/app"
            className="inline-flex items-center gap-2 rounded-lg bg-[#3478F6] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#2968DE]"
          >
            Launch Workspace
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle navigation menu"
          className="rounded-lg border border-[#1E2D45] p-2 text-[#9AA9BF] hover:text-white md:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-[#1E2D45] bg-[#0D1525] px-4 py-4 md:hidden">
          <div className="flex flex-col space-y-2">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-[#9AA9BF] hover:bg-[#111C2E] hover:text-white"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-2 flex flex-col gap-2">
              <Link
                href="/get-started"
                onClick={() => setOpen(false)}
                className="rounded-lg border border-[#1E2D45] px-3 py-2 text-center text-sm font-medium text-[#F5F7FC]"
              >
                Get Started
              </Link>
              <Link
                href="/app"
                onClick={() => setOpen(false)}
                className="rounded-lg bg-[#3478F6] px-3 py-2 text-center text-sm font-semibold text-white"
              >
                Launch Workspace
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
