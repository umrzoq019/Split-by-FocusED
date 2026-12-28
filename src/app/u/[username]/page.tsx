"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { BadgePill, type StyledBadge } from "@/components/BadgePill";
import { getSupabase } from "@/lib/supabase/client";
import { levelProgress } from "@/lib/drill/xp";

interface PublicProfile {
  id: string;
  username: string;
  display_name: string;
  xp: number;
  tokens: number;
  level: number;
  total_answered: number;
  total_correct: number;
  current_streak: number;
  longest_streak: number;
  is_banned: boolean;
}

export default function PublicProfilePage() {
  const params = useParams();
  const raw = Array.isArray(params?.username) ? params.username[0] : params?.username;
  const handle = String(raw ?? "").toLowerCase();

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null as PublicProfile | null);
  const [badges, setBadges] = useState([] as StyledBadge[]);

  useEffect(() => {
    const sb = getSupabase();
    if (!sb || !handle) {
      setLoading(false);
      return;
    }

    sb.from("split_profiles")
      .select("id,username,display_name,xp,tokens,level,total_answered,total_correct,current_streak,longest_streak,is_banned")
      .eq("username", handle)
      .maybeSingle()
      .then(async ({ data }) => {
        if (!data) {
          setLoading(false);
          return;
        }
        const p = data as PublicProfile;
        setProfile(p);

        const [{ data: ub }, { data: allB }] = await Promise.all([
          sb.from("split_user_badges").select("badge_id").eq("user_id", p.id),
          sb.from("split_badges").select("id,name,description,icon,color,bg_color,text_color,font_size,font_family,radius"),
        ]);
        const owned = new Set(((ub ?? []) as { badge_id: string }[]).map((x) => x.badge_id));
        setBadges(((allB ?? []) as StyledBadge[]).filter((b) => owned.has(b.id)));
        setLoading(false);
      });
  }, [handle]);

  if (loading) {
    return (
      <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-6 px-4 py-4">
        <SiteHeader />
        <p className="font-mono text-sm text-zinc-500">loading @{handle}…</p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-6 px-4 py-4">
        <SiteHeader />
        <main className="py-16 text-center font-mono">
          <h1 className="text-xl font-bold">user not found</h1>
          <p className="mt-2 text-xs text-zinc-500">no split profile matches @{handle}</p>
          <Link href="/leaderboard" className="mt-6 inline-block rounded border border-white/15 px-4 py-2 text-xs hover:text-[var(--accent)]">
            back to leaderboard
          </Link>
        </main>
      </div>
    );
  }

  if (profile.is_banned) {
    return (
      <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-6 px-4 py-4">
        <SiteHeader />
        <main className="py-16 text-center font-mono">
          <h1 className="text-xl font-bold">account suspended</h1>
          <p className="mt-2 text-xs text-zinc-500">
            @{profile.username} is hidden from public view and the leaderboard
          </p>
          <Link href="/leaderboard" className="mt-6 inline-block rounded border border-white/15 px-4 py-2 text-xs hover:text-[var(--accent)]">
            back to leaderboard
          </Link>
        </main>
      </div>
    );
  }

  const lv = levelProgress(profile.xp);
  const acc =
    profile.total_answered > 0
      ? Math.round((profile.total_correct / profile.total_answered) * 100)
      : 0;

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-6 px-4 py-4">
      <SiteHeader />

      <main className="space-y-6">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--accent)_20%,transparent)] font-mono text-2xl font-bold text-[var(--accent)]">
            {(profile.display_name || profile.username).slice(0, 1).toUpperCase()}
          </div>
          <div>
            <h1 className="font-mono text-2xl font-bold text-zinc-100">{profile.display_name}</h1>
            <p className="font-mono text-xs text-zinc-500">@{profile.username}</p>
          </div>
        </div>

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
            <span>{lv.curXp}/{lv.nextXp} xp</span>
          </div>
          <div className="h-2 overflow-hidden rounded bg-white/[0.06]">
            <div className="h-full rounded bg-[var(--accent)]" style={{ width: `${lv.pct}%` }} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            ["xp", `${profile.xp}`],
            ["solved", `${profile.total_answered}`],
            ["accuracy", `${acc}%`],
            ["streak", `${profile.current_streak}d (best ${profile.longest_streak}d)`],
          ].map(([k, v]) => (
            <div key={k} className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
              <div className="font-mono text-[11px] uppercase tracking-widest text-zinc-500">{k}</div>
              <div className="font-mono text-lg font-semibold tabular-nums text-[var(--accent)]">{v}</div>
            </div>
          ))}
        </div>

        <div className="pt-2">
          <Link href="/leaderboard" className="font-mono text-xs opacity-60 hover:text-[var(--accent)] hover:opacity-100">
            ← back to leaderboard
          </Link>
        </div>
      </main>
    </div>
  );
}
