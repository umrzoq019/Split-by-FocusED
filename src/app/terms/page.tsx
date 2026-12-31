import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";

export default function TermsPage() {
  return (
    <div className="mx-auto min-h-screen max-w-3xl px-4 py-8">
      <SiteHeader />

      <main className="mt-10 space-y-6 text-sm leading-relaxed">
        <div>
          <h1 className="font-mono text-2xl font-bold tracking-tight">Terms of Use</h1>
          <p className="mt-1 font-mono text-xs opacity-50">
            Split by FocusED · Last updated January 2027
          </p>
        </div>

        <section className="space-y-2 opacity-85">
          <h2 className="font-mono text-sm font-semibold text-[var(--accent)]">1. Service</h2>
          <p>
            Split by FocusED is a free, browser-based SAT Math speed-drill app operated by FocusED.
            By accessing or using Split, you agree to these terms.
          </p>
        </section>

        <section className="space-y-2 opacity-85">
          <h2 className="font-mono text-sm font-semibold text-[var(--accent)]">2. Accounts & Fair Play</h2>
          <p>
            You may practice as a guest or sign in with a FocusED account to save XP, streaks,
            badges, and leaderboard rankings. You agree not to automate submissions, manipulate
            timers or scores, spoof another user, or attempt to bypass access controls. Accounts
            that abuse the platform may be suspended.
          </p>
        </section>

        <section className="space-y-2 opacity-85">
          <h2 className="font-mono text-sm font-semibold text-[var(--accent)]">3. Content & Rights</h2>
          <p>
            The Split name, interface and software are © {new Date().getFullYear()} FocusED. Practice questions are for study only; many were written with AI assistance and may contain mistakes, so please report any you find. They are not real exam questions released for this app. If you believe a question copies your work, contact us and we will remove it.
            Please do not bulk-scrape, redistribute, or resell questions from the app without
            permission. Source code published on{" "}
            <a
              href="https://github.com/umrzoq019/Split-by-FocusED"
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-[var(--accent)]"
            >
              GitHub
            </a>{" "}
            remains subject to the repository terms.
          </p>
          <p className="text-xs opacity-70">
            SAT® is a registered trademark of the College Board, which is not affiliated with and
            does not endorse FocusED or Split by FocusED.
          </p>
        </section>

        <section className="space-y-2 opacity-85">
          <h2 className="font-mono text-sm font-semibold text-[var(--accent)]">4. Availability</h2>
          <p>
            Split is provided &ldquo;as is&rdquo; without warranties of uninterrupted uptime or
            specific exam outcomes. Features and questions may be updated or removed at any time.
          </p>
        </section>

        <section className="space-y-2 opacity-85">
          <h2 className="font-mono text-sm font-semibold text-[var(--accent)]">5. Contact</h2>
          <p>
            Questions or copyright notices? Email{" "}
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
