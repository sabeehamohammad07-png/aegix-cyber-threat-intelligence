import React from "react";
import { PublicNavbar } from "@/components/PublicNavbar";
import { PublicFooter } from "@/components/PublicFooter";
import { FeaturesSection, ImpactSection } from "@/components/LandingSections";

export default function FeaturesPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#080D19]">
      <PublicNavbar />
      <main className="flex-1 pt-6">
        <FeaturesSection />
        <ImpactSection />
      </main>
      <PublicFooter />
    </div>
  );
}
