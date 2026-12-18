import React from "react";
import { PublicNavbar } from "@/components/PublicNavbar";
import { PublicFooter } from "@/components/PublicFooter";
import { HowItWorksSection } from "@/components/LandingSections";

export default function HowItWorksPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#080D19]">
      <PublicNavbar />
      <main className="flex-1">
        <HowItWorksSection />
      </main>
      <PublicFooter />
    </div>
  );
}
