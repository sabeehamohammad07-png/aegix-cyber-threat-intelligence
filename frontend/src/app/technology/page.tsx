import React from "react";
import { PublicNavbar } from "@/components/PublicNavbar";
import { PublicFooter } from "@/components/PublicFooter";
import { TechnologySection } from "@/components/LandingSections";

export default function TechnologyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#080D19]">
      <PublicNavbar />
      <main className="flex-1 pt-6">
        <TechnologySection />
      </main>
      <PublicFooter />
    </div>
  );
}
