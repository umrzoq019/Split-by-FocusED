import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";

export default function PrivacyPage() {
  return (
    <div className="mx-auto min-h-screen max-w-3xl px-4 py-8">
      <SiteHeader />

      <main className="mt-10 space-y-6 text-sm leading-relaxed">
        <div>
          <h1 className="font-mono text-2xl font-bold tracking-tight">Privacy Policy</h1>
          <p className="mt-1 font-mono text-xs opacity-50">
            Split by FocusED · Last updated December 2026
          </p>
        </div>

        <section className="space-y-2 opacity-85">
          <h2 className="font-mono text-sm font-semibold text-[var(--accent)]">1. What We Store</h2>
          <p>
            If you sign in, Split uses Supabase (shared with FocusED) to store your account email,
            display name, drill history, accuracy, speed stats, XP, tokens, streaks, and badges.
            Display names, scores, and badges may appear on the public leaderboard.
          </p>
        </section>

        <section className="space-y-2 opacity-85">
          <h2 className="font-mono text-sm font-semibold text-[var(--accent)]">2. Local Browser Storage</h2>
          <p>
            Split stores your preferences locally in your browser — theme, keyboard shortcuts,
            drill configuration, recent-question anti-repeat history, missed/flagged items, and
            dismissed notices. Guest drill data stays on your device unless you sign in.
          </p>
        </section>

        <section className="space-y-2 opacity-85">
          <h2 className="font-mono text-sm font-semibold text-[var(--accent)]">3. How We Use Data</h2>
          <p>
            We use this data only to run Split, keep your progress synced across devices, calculate
            leaderboards, and prevent abuse. We do not sell your personal information.
          </p>
        </section>

        <section className="space-y-2 opacity-85">
          <h2 className="font-mono text-sm font-semibold text-[var(--accent)]">4. Your Choices & Deletion</h2>
          <p>
            You can clear local browser data anytime from your browser settings. To delete your
            account or request removal of stored records, email{" "}
            <a href="mailto:umrzoqprimqulov48@gmail.com" className="underline hover:text-[var(--accent)]">
              umrzoqprimqulov48@gmail.com
            </a>{" "}
            or message{" "}
            <a
              href="https://t.me/venerable19"
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-[var(--accent)]"
            >
              @venerable19
            </a>{" "}
            on Telegram.
          </p>
        </section>

        <div className="pt-4">
          <Link href="/" className="font-mono text-xs opacity-60 hover:text-[var(--accent)] hover:opacity-100">
            ← back to drill
          </Link>
        </div>
      </main>
    </div>
  );
}
