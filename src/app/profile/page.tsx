"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SetPassword } from "@/components/SetPassword";
import { DomainStats } from "@/components/drill/DomainStats";
import { BadgePill, type StyledBadge } from "@/components/BadgePill";
import { getSupabase } from "@/lib/supabase/client";
import { fetchProfileAndSessions, type SplitProfile, type SplitSession } from "@/lib/drill/history";
import { levelProgress } from "@/lib/drill/xp";

function Sparkline({ values, color }: { values: number[]; color: string }) {
  if (values.length < 2) return null;
  const w = 220;
  const h = 44;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(0.01, max - min);
  const pts = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * w;
      const y = h - 4 - ((v - min) / span) * (h - 8);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-11 w-full">
      <polyline fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" points={pts} />
    </svg>
  );
}

export default function ProfilePage() {
  const [loading, setLoading] = useState(true);
  const [signedIn, setSignedIn] = useState(false);
  const [profile, setProfile] = useState(null as SplitProfile | null);
  const [username, setUsername] = useState("");
  const [usernameDraft, setUsernameDraft] = useState("");
  const [editingHandle, setEditingHandle] = useState(false);
  const [handleMsg, setHandleMsg] = useState("");
  const [handleErr, setHandleErr] = useState(false);
  const [sessions, setSessions] = useState([] as SplitSession[]);
  const [badges, setBadges] = useState([] as StyledBadge[]);

  useEffect(() => {
    fetchProfileAndSessions().then(async (res) => {
      setSignedIn(Boolean(res.user));
      setProfile(res.profile);
      setSessions(res.sessions);

      const sb = getSupabase();
      if (sb && res.profile) {
        const [{ data: ub }, { data: allB }, { data: pRow }] = await Promise.all([
          sb.from("split_user_badges").select("badge_id").eq("user_id", res.profile.id),
          sb.from("split_badges").select("id,name,description,icon,color,bg_color,text_color,font_size,font_family,radius"),
          sb.from("split_profiles").select("username").eq("id", res.profile.id).maybeSingle(),
        ]);
        const ownedIds = new Set(((ub ?? []) as { badge_id: string }[]).map((x) => x.badge_id));
        setBadges(((allB ?? []) as StyledBadge[]).filter((b) => ownedIds.has(b.id)));
        const u = (pRow as { username?: string | null } | null)?.username ?? "";
        setUsername(u);
        setUsernameDraft(u);
      }
      setLoading(false);
    });
  }, []);

  const saveUsername = async () => {
    const sb = getSupabase();
    if (!sb || !profile) return;
    const next = usernameDraft.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,20}$/.test(next)) {
      setHandleErr(true);
      setHandleMsg("3–20 chars: a–z, 0–9, or _ only");
      return;
    }
    setHandleErr(false);
    setHandleMsg("saving…");
    const { error } = await sb
      .from("split_profiles")
      .update({ username: next })
      .eq("id", profile.id);
    if (error) {
      setHandleErr(true);
      setHandleMsg(error.message.includes("duplicate") ? "that username is taken" : error.message);
      return;
    }
    setUsername(next);
    setEditingHandle(false);
    setHandleErr(false);
    setHandleMsg("updated");
    setTimeout(() => setHandleMsg(""), 2500);
  };

  const signOut = async () => {
    const sb = getSupabase();
    if (!sb) return;
    await sb.auth.signOut();
    window.location.href = "/";
  };

  const recentAsc = [...sessions].slice(0, 12).reverse();
  const accSeries = recentAsc.map((s) => Number(s.accuracy ?? 0));
  const secSeries = recentAsc.map((s) => Number((s.avg_ms ?? 0) / 1000));
  const lv = levelProgress(profile?.xp ?? 0);
  const overallAcc =
    profile && profile.total_answered > 0
      ? Math.round((profile.total_correct / profile.total_answered) * 100)
      : 0;

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-6 px-4 py-4">
      <SiteHeader />

      {loading ? (
        <p className="font-mono text-sm text-zinc-500">loading profile…</p>
      ) : (
        <main className="space-y-6">
          {!signedIn ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-4 font-mono text-xs text-zinc-400">
              <span>showing local guest history · sign in to earn XP, tokens &amp; appear on the leaderboard</span>
              <Link href="/login" className="rounded-lg bg-[var(--accent)] px-3 py-1.5 font-semibold text-[var(--accent-fg)]">
                sign in
              </Link>
            </div>
          ) : (
            profile && (
              <div className="space-y-5">
                {profile.is_banned && (
                  <div className="rounded-xl border border-red-500/30 bg-red-500/[0.06] px-4 py-3 font-mono text-xs text-red-300">
                    this account is suspended · runs won&apos;t be saved or ranked and your public profile is hidden
                  </div>
                )}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--accent)_20%,transparent)] font-mono text-lg font-bold text-[var(--accent)]">
                      {profile.display_name.slice(0, 1).toUpperCase()}
                    </div>
                    <div>
                      <div className="font-mono text-xl font-bold text-zinc-100">{profile.display_name}</div>
                      <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-zinc-500">
                        {username && <span>@{username}</span>}
                        {username && (
                          <Link href={`/u/${username}`} className="text-[var(--accent)] opacity-80 hover:opacity-100">
                            public profile ↗
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingHandle((v) => !v);
                            setHandleMsg("");
                            setUsernameDraft(username);
                          }}
                          className="underline opacity-60 hover:opacity-100"
                        >
                          {editingHandle ? "cancel" : "change username"}
                        </button>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={signOut}
                    className="rounded-lg border border-white/10 px-3 py-1.5 font-mono text-xs text-zinc-400 hover:text-zinc-100"
                  >
                    sign out
                  </button>
                </div>

                {editingHandle && (
                  <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-white/[0.02] p-3 font-mono text-xs">
                    <span className="opacity-50">@</span>
                    <input
                      value={usernameDraft}
                      onChange={(e) => setUsernameDraft(e.target.value.toLowerCase())}
                      placeholder="your_handle"
                      className="rounded border border-white/15 bg-black/30 px-2.5 py-1 text-zinc-100 outline-none focus:border-[var(--accent)]"
                    />
                    <button
                      type="button"
                      onClick={() => void saveUsername()}
                      className="rounded bg-[var(--accent)] px-3 py-1 font-semibold text-[var(--accent-fg)]"
                    >
                      save
                    </button>
                    <span className="text-[11px] opacity-45">once every 30 days</span>
                  </div>
                )}

                {handleMsg && (
                  <p className={`font-mono text-xs ${handleErr ? "text-red-400" : "text-[var(--accent)]"}`}>
                    {handleMsg}
                  </p>
                )}

                {badges.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {badges.map((b) => (
                      <BadgePill key={b.id} badge={b} />
                    ))}
                  </div>
                )}

                <div className="space-y-1.5">
                  <div className="flex justify-between font-mono text-xs text-zinc-400">
                    <span>level {lv.level}</span>
                    <span>
                      {lv.curXp}/{lv.nextXp} xp
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded bg-white/[0.06]">
                    <div className="h-full rounded bg-[var(--accent)]" style={{ width: `${lv.pct}%` }} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {[
                    ["xp", `${profile.xp}`],
                    ["tokens", `${profile.tokens}`],
                    ["solved", `${profile.total_answered}`],
                    ["streak", `${profile.current_streak}d · ${overallAcc}%`],
                  ].map(([k, v]) => (
                    <div key={k} className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                      <div className="font-mono text-[11px] uppercase tracking-widest text-zinc-500">{k}</div>
                      <div className="font-mono text-2xl font-semibold tabular-nums text-[var(--accent)]">{v}</div>
                    </div>
                  ))}
                </div>
              </div>
            )
          )}

          {signedIn && profile && (
            <p className="font-mono text-xs text-zinc-500">best daily streak: {profile.longest_streak}d</p>
          )}
          <DomainStats sessions={sessions} />
          {signedIn && <SetPassword />}

          {recentAsc.length >= 2 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                <div className="mb-2 font-mono text-[11px] uppercase tracking-widest text-zinc-500">accuracy % trend</div>
                <Sparkline values={accSeries} color="var(--accent)" />
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                <div className="mb-2 font-mono text-[11px] uppercase tracking-widest text-zinc-500">avg sec / q trend</div>
                <Sparkline values={secSeries} color="#38bdf8" />
              </div>
            </div>
          )}

          <div className="space-y-2">
            <div className="font-mono text-[11px] uppercase tracking-widest text-zinc-500">recent sessions</div>
            {sessions.length === 0 ? (
              <p className="font-mono text-xs text-zinc-500">no sessions yet — finish a drill on / to see stats.</p>
            ) : (
              <div className="divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/10">
                {sessions.slice(0, 10).map((s) => (
                  <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 font-mono text-xs">
                    <span className="text-zinc-200">
                      {s.mode} · {s.difficulty}
                    </span>
                    <span className="tabular-nums text-zinc-400">
                      {s.correct}/{s.answered} ({Math.round(Number(s.accuracy))}%) · {(Number(s.avg_ms) / 1000).toFixed(1)}s/q
                      {s.xp_earned > 0 && <span className="ml-2 text-[var(--accent)]">+{s.xp_earned} xp</span>}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </main>
      )}
    </div>
  );
}
