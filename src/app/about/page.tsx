import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata: Metadata = { title: "About · SPLIT", alternates: { canonical: "/about" } };

export default function AboutPage() {
  return (
    <div className="mx-auto min-h-screen max-w-3xl px-4 py-8">
      <SiteHeader />
      <main className="mt-10 space-y-5 text-sm leading-relaxed">
        <h1 className="font-mono text-2xl font-bold tracking-tight">About Split</h1>
        <p>Split is a free, keyboard-first drill for SAT Math speed and accuracy. It is part of FocusED and built by Umrzoq Pimqulov.</p>
        <h2 className="font-mono font-semibold text-[var(--accent)]">How AI was used</h2>
        <p>AI tools, including Claude by Anthropic, helped write the code and many of the practice questions. Answers to generated questions are computed by code, but mistakes are still possible. Use “report bad question” if you find one.</p>
        <h2 className="font-mono font-semibold text-[var(--accent)]">Built with</h2>
        <p>Next.js, Supabase, Vercel, KaTeX and Lucide icons.</p>
        <p className="text-xs opacity-70">SAT® is a trademark registered by the College Board, which is not affiliated with and does not endorse Split or FocusED.</p>
        <Link href="/" className="font-mono text-xs underline">← back to drill</Link>
      </main>
    </div>
  );
}
