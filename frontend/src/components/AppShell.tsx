"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Brain,
  FileText,
  Globe,
  History,
  LayoutDashboard,
  Menu,
  Network,
  Search,
  Settings,
  Shield,
  Smartphone,
  X,
} from "lucide-react";
import { AegixLogo } from "@/components/AegixLogo";
import { fetchMemoryActivity } from "@/services/api";
import type { HindsightOperationRecord } from "@/types/aegix";

const WORKSPACE_NAV = [
  { href: "/app", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/app/apk", label: "APK Analysis", icon: Smartphone },
  { href: "/app/website", label: "Website Analysis", icon: Globe },
  { href: "/app/intelligence", label: "Threat Intelligence", icon: Network },
  { href: "/app/history", label: "Investigation History", icon: History },
  { href: "/app/memory", label: "Hindsight Memory", icon: Brain },
  { href: "/app/reports", label: "Reports", icon: FileText },
  { href: "/app/settings", label: "Settings", icon: Settings },
];

export function AppShell({
  children,
  title,
  subtitle,
}: {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const [notifOpen, setNotifOpen] = useState(false);
  const [recentOps, setRecentOps] = useState<HindsightOperationRecord[]>([]);

  useEffect(() => {
    let active = true;
    fetchMemoryActivity().then((res) => {
      if (active) setRecentOps(res.data.slice(0, 5));
    });
    return () => {
      active = false;
    };
  }, [pathname]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchValue.trim();
    router.push(q ? `/app/history?search=${encodeURIComponent(q)}` : "/app/history");
  };

  const renderSidebarLinks = (onNavigate?: () => void) => (
    <nav className="flex-1 space-y-1 px-3 py-4">
      {WORKSPACE_NAV.map((item) => {
        const Icon = item.icon;
        const active = item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
              active
                ? "border border-[#3478F6]/40 bg-[#3478F6]/15 text-[#F5F7FC]"
                : "border border-transparent text-[#9AA9BF] hover:bg-[#111C2E] hover:text-[#F5F7FC]"
            }`}
          >
            <Icon className={`h-4 w-4 shrink-0 ${active ? "text-[#25C9E8]" : "text-[#9AA9BF]"}`} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-[#080D19] text-[#F5F7FC]">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden w-64 shrink-0 flex-col border-r border-[#1E2D45] bg-[#0D1525] lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-[#1E2D45] px-5">
          <Link href="/" className="focus:outline-none">
            <AegixLogo size="sm" showTagline />
          </Link>
        </div>

        {renderSidebarLinks()}

        <div className="border-t border-[#1E2D45] p-4">
          <div className="rounded-lg border border-[#1E2D45] bg-[#111C2E] p-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#25C9E8]">
              <Shield className="h-3.5 w-3.5" />
              Prototype Workspace
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[#9AA9BF]">
              Open evaluation workspace (no auth gate). Static analysis only.
            </p>
            <Link
              href="/"
              className="mt-2.5 inline-block text-[11px] font-medium text-[#3478F6] hover:underline"
            >
              &larr; Public Overview
            </Link>
          </div>
        </div>
      </aside>

      {/* Mobile / Tablet Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-64 flex-col border-r border-[#1E2D45] bg-[#0D1525]">
            <div className="flex h-16 items-center justify-between border-b border-[#1E2D45] px-4">
              <Link href="/" onClick={() => setMobileOpen(false)}>
                <AegixLogo size="sm" showTagline />
              </Link>
              <button
                type="button"
                aria-label="Close navigation"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-[#9AA9BF] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderSidebarLinks(() => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[#1E2D45] bg-[#080D19]/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-[#1E2D45] p-2 text-[#9AA9BF] hover:text-white lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="lg:hidden">
              <Link href="/app">
                <AegixLogo size="sm" />
              </Link>
            </div>

            <form onSubmit={handleSearch} className="relative hidden sm:block sm:w-72 md:w-80">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9AA9BF]" />
              <input
                type="search"
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                placeholder="Search Case ID, domain, SHA-256..."
                aria-label="Search investigations"
                className="w-full rounded-lg border border-[#1E2D45] bg-[#0D1525] py-1.5 pl-9 pr-3 text-xs text-[#F5F7FC] placeholder-[#9AA9BF]/70 focus:border-[#3478F6] focus:outline-none"
              />
            </form>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden rounded-full border border-[#25C9E8]/30 bg-[#25C9E8]/10 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#25C9E8] md:inline-flex">
              Prototype Workspace
            </span>

            <div className="relative">
              <button
                type="button"
                aria-label="Recent memory and investigation activity"
                onClick={() => setNotifOpen((v) => !v)}
                className="relative rounded-lg border border-[#1E2D45] bg-[#0D1525] p-2 text-[#9AA9BF] hover:border-[#3478F6]/50 hover:text-white"
              >
                <Bell className="h-4 w-4" />
                {recentOps.length > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#25C9E8]" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-[#1E2D45] bg-[#111C2E] p-3 shadow-panel">
                  <div className="flex items-center justify-between border-b border-[#1E2D45] pb-2">
                    <span className="text-xs font-semibold text-[#F5F7FC]">Recent Activity</span>
                    <Link
                      href="/app/memory"
                      onClick={() => setNotifOpen(false)}
                      className="text-[11px] text-[#25C9E8] hover:underline"
                    >
                      Memory Log
                    </Link>
                  </div>
                  <div className="mt-2 space-y-2 max-h-64 overflow-y-auto">
                    {recentOps.length === 0 ? (
                      <p className="py-3 text-center text-xs text-[#9AA9BF]">No recent activity.</p>
                    ) : (
                      recentOps.map((op) => (
                        <div key={op.id} className="rounded-lg bg-[#0D1525] p-2 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-[10px] uppercase text-[#25C9E8]">
                              {op.operation}
                            </span>
                            <span className="text-[10px] text-[#9AA9BF]">
                              {op.status}
                            </span>
                          </div>
                          <p className="mt-1 line-clamp-2 text-[11px] text-[#F5F7FC]/90">
                            {op.query_or_summary}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <Link
              href="/app/settings"
              aria-label="Workspace settings"
              className="rounded-lg border border-[#1E2D45] bg-[#0D1525] p-2 text-[#9AA9BF] hover:border-[#3478F6]/50 hover:text-white"
            >
              <Settings className="h-4 w-4" />
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {(title || subtitle) && (
            <div className="mb-6">
              {title && <h1 className="text-2xl font-bold tracking-tight text-[#F5F7FC]">{title}</h1>}
              {subtitle && <p className="mt-1 text-sm text-[#9AA9BF]">{subtitle}</p>}
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
