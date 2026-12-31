"use client";

import { useState } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [password, setPassword] = useState("");
  const [isNew, setIsNew] = useState(false);

  const configured = isSupabaseConfigured();
  const redirectTo = () => `${window.location.origin}/profile`;

  const signInGoogle = async () => {
    const sb = getSupabase();
    if (!sb) return;
    setBusy(true);
    setErr(null);
    const { error } = await sb.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: redirectTo() },
    });
    if (error) setErr(error.message);
    setBusy(false);
  };

  const withPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const sb = getSupabase();
    if (!sb) return;
    setBusy(true);
    setErr(null);
    setMsg(null);
    const creds = { email: email.trim(), password };
    const { data, error } = isNew
      ? await sb.auth.signUp({ ...creds, options: { emailRedirectTo: redirectTo() } })
      : await sb.auth.signInWithPassword(creds);
    if (error) setErr(error.message);
    // no session after sign-up means the project asks for email confirmation
    else if (!data.session) setMsg("Check your inbox to confirm. Already registered? Sign in or use the email link.");
    else window.location.assign("/profile");
    setBusy(false);
  };

  const signInEmail = async () => {
    const sb = getSupabase();
    if (!sb) return;
    if (!email.trim()) return setErr("Enter your email first.");
    setBusy(true);
    setErr(null);
    setMsg(null);
    const { error } = await sb.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: redirectTo() },
    });
    if (error) setErr(error.message);
    else setMsg("Check your inbox for the sign-in link.");
    setBusy(false);
  };

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-6 px-4 py-4">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-5">
        <div className="space-y-1">
          <h1 className="font-mono text-2xl font-bold text-zinc-100">sign in</h1>
          <p className="font-mono text-xs text-zinc-500">
            uses your FocusED account · saves XP, tokens, streaks &amp; leaderboards
          </p>
        </div>

        {!configured ? (
          <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.02] p-4 font-mono text-xs text-zinc-400">
            <p>Supabase env vars are not configured in this environment yet. You can still drill in guest mode.</p>
            <Link href="/" className="inline-block rounded-lg bg-[var(--accent)] px-3.5 py-2 font-semibold text-[var(--accent-fg)]">
              back to drill
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            <button
              type="button"
              disabled={busy}
              onClick={signInGoogle}
              className="w-full rounded-lg bg-[var(--accent)] py-2.5 font-mono text-sm font-semibold text-[var(--accent-fg)] hover:brightness-110 disabled:opacity-50"
            >
              continue with google
            </button>

            <div className="flex items-center gap-3 font-mono text-[11px] text-zinc-600">
              <div className="h-px flex-1 bg-white/10" />
              <span>or</span>
              <div className="h-px flex-1 bg-white/10" />
            </div>

            <form onSubmit={withPassword} className="space-y-2.5">
              <input
                type="email"
                required
                autoComplete="email"
                aria-label="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-white/10 bg-black/30 px-3.5 py-2.5 font-mono text-sm text-zinc-100 outline-none placeholder:text-zinc-600 focus:border-white/30"
              />
              <input
                type="password"
                required
                minLength={isNew ? 8 : undefined}
                autoComplete={isNew ? "new-password" : "current-password"}
                aria-label="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isNew ? "choose a password (8+ characters)" : "password"}
                className="w-full rounded-lg border border-white/10 bg-black/30 px-3.5 py-2.5 font-mono text-sm text-zinc-100 outline-none placeholder:text-zinc-600 focus:border-white/30"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-lg border border-white/15 py-2.5 font-mono text-sm text-zinc-200 hover:bg-white/[0.05] disabled:opacity-50"
              >
                {isNew ? "create account" : "sign in"}
              </button>
            </form>
            <div className="flex flex-wrap justify-between gap-2 font-mono text-xs text-zinc-400">
              <button
                type="button"
                onClick={() => {
                  setIsNew((v) => !v);
                  setErr(null);
                  setMsg(null);
                }}
                className="underline-offset-2 hover:underline"
              >
                {isNew ? "I have an account" : "create an account"}
              </button>
              <button type="button" disabled={busy} onClick={() => void signInEmail()} className="underline-offset-2 hover:underline">
                {isNew ? "email me a link instead" : "forgot password? email me a link"}
              </button>
            </div>

            {msg && <p className="font-mono text-xs text-[var(--accent)]">{msg}</p>}
            {err && <p className="font-mono text-xs text-red-400">{err}</p>}
          </div>
        )}

        <Link href="/" className="font-mono text-xs text-zinc-500 hover:text-zinc-200">
          ← continue as guest
        </Link>
      </main>
    </div>
  );
}
