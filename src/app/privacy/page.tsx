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
            Split by FocusED · Last updated January 2027
          </p>
        </div>

        <section className="space-y-2 opacity-85">
          <h2 className="font-mono text-sm font-semibold text-[var(--accent)]">1. What We Store</h2>
          <p>
            If you create an account (email link, email and password, or Google), we store your email, display name, username and avatar, plus your drill history, accuracy, speed, XP, tokens, streaks, badges and any question reports you send. Passwords are handled by Supabase Auth; we cannot read them. Accounts are shared with FocusED.
          </p>
        </section>

        <section className="space-y-2 opacity-85">
          <h2 className="font-mono text-sm font-semibold text-[var(--accent)]">2. What Others Can See</h2>
          <p>
            Your display name, username, avatar, level, scores, streaks and badges can appear on the leaderboard and your public profile. Your email is not shown there. A challenge link contains question IDs and a score, not your identity.
          </p>
        </section>

        <section className="space-y-2 opacity-85">
          <h2 className="font-mono text-sm font-semibold text-[var(--accent)]">3. In Your Browser and Services We Use</h2>
          <p>
            Preferences, shortcuts, recent and missed questions and guest results are kept in your browser. Data for accounts is hosted by Supabase, the site is hosted by Vercel, and Vercel Analytics records anonymous page visits. We use your data to run Split, sync progress, rank scores, improve questions and prevent abuse. We do not sell it.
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
