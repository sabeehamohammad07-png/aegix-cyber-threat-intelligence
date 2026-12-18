import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AEGIX — Threat Intelligence That Remembers",
  description:
    "AI-Driven Cyber Threat Intelligence & Persistent Memory System combining Android APK static analysis, Website/URL threat investigation, and Hindsight persistent memory.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#080D19] font-sans text-[#F5F7FC] antialiased selection:bg-[#3478F6]/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}
