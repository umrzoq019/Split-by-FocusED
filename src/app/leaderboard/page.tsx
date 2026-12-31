"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { BadgePill, type StyledBadge } from "@/components/BadgePill";
import { getSupabase } from "@/lib/supabase/client";
import { fetchLeaderboard, type LbMetric, type LbMode, type LbPeriod, type LeaderboardRow } from "@/lib/drill/history";


const PERIODS: { key: LbPeriod; label: string }[] = [
  { key: "daily", label: "daily" },
  { key: "weekly", label: "weekly" },
  { key: "monthly", label: "monthly" },
  { key: "all_time", label: "all-time" },
];

export default function LeaderboardPage() {
  const [period, setPeriod] = useState<LbPeriod>("weekly");
  const [metric, setMetric] = useState<LbMetric>("xp");
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [badgeDefs, setBadgeDefs] = useState(new Map() as Map<string, StyledBadge>);
  const [userBadgeRows, setUserBadgeRows] = useState([] as { user_id: string; badge_id: string }[]);
  const [usernamesById, setUsernamesById] = useState({} as Record<string, string>);
  const [live, setLive] = useState(true);
  const [mode, setMode] = useState<LbMode>("all");
  const [page, setPage] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Badge definitions are small and public; load them once.
  useEffect(() => {
    const sb = getSupabase();
    if (!sb) return;
    sb.from("split_badges")
      .select("id,name,description,icon,color,bg_color,text_color,font_size,font_family,radius")
      .then(({ data }) => {
        const map = new Map<string, StyledBadge>();
        for (const b of (data ?? []) as StyledBadge[]) map.set(b.id, b);
        setBadgeDefs(map);
      });
  }, []);

  // Only fetch handles and badges for the users actually on the board (phase 3).
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchLeaderboard(period, metric, mode, page).then(async (res) => {
      if (cancelled) return;
      setRows(res.rows);
      setLive(res.live);
      setUserId(res.userId);
      setHasNext(res.hasNext);
      setLoading(false);

      const ids = res.rows.map((r) => r.user_id);
      const sb = getSupabase();
      if (!sb || ids.length === 0) {
        setUsernamesById({});
        setUserBadgeRows([]);
        return;
      }
      const [{ data: pRes }, { data: ubRes }] = await Promise.all([
        sb.from("split_profiles").select("id,username").in("id", ids),
        sb.from("split_user_badges").select("user_id,badge_id").in("user_id", ids),
      ]);
      if (cancelled) return;
      const uNames: Record<string, string> = {};
      for (const p of (pRes ?? []) as { id: string; username: string | null }[]) {
        if (p.username) uNames[p.id] = p.username;
      }
      setUsernamesById(uNames);
      setUserBadgeRows((ubRes ?? []) as { user_id: string; badge_id: string }[]);
    }).catch(() => {
      if (!cancelled) setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [period, metric, mode, page]);

  const badgesByUser = useMemo(() => {
    const uMap = new Map<string, StyledBadge[]>();
    for (const ub of userBadgeRows) {
      const badge = badgeDefs.get(ub.badge_id);
      if (!badge) continue;
      const list = uMap.get(ub.user_id) ?? [];
      list.push(badge);
      uMap.set(ub.user_id, list);
    }
    return uMap;
  }, [badgeDefs, userBadgeRows]);

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-5 px-4 py-4">
      <SiteHeader />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 rounded-lg border border-white/10 bg-white/[0.02] p-1 font-mono text-xs">
          {PERIODS.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => {
                setPeriod(p.key);
                setPage(0);
              }}
              className={`rounded-md px-2.5 py-1 transition-colors ${
                period === p.key ? "bg-[var(--accent)] font-semibold text-[var(--accent-fg)]" : "text-zinc-400 hover:text-zinc-100"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex gap-1 rounded-lg border border-white/10 bg-white/[0.02] p-1 font-mono text-xs">
          {(["xp", "speed"] as LbMetric[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMetric(m);
                setPage(0);
              }}
              className={`rounded-md px-2.5 py-1 transition-colors ${
                metric === m ? "bg-white/15 font-semibold text-zinc-100" : "text-zinc-400 hover:text-zinc-100"
              }`}
            >
              {m === "xp" ? "xp / tokens" : "fastest sec/q"}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
        <label className="text-zinc-400">
          mode{" "}
          <select
            value={mode}
            onChange={(e) => {
              setMode(e.target.value as LbMode);
              setPage(0);
            }}
            className="rounded border border-white/10 bg-[var(--surface)] px-2 py-1 text-zinc-100"
          >
            {(["all", "time", "questions", "zen", "retry"] as LbMode[]).map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-center gap-2 text-zinc-400">
          <button type="button" disabled={page === 0} onClick={() => setPage((n) => n - 1)} className="rounded border border-white/10 px-2 py-1 disabled:opacity-30">
            prev
          </button>
          <span>page {page + 1}</span>
          <button type="button" disabled={!hasNext} onClick={() => setPage((n) => n + 1)} className="rounded border border-white/10 px-2 py-1 disabled:opacity-30">
            next
          </button>
        </div>
      </div>

      {!userId && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3 font-mono text-xs text-zinc-400">
          <span>
            {live
              ? "sign in to rank on the public leaderboard"
              : "preview mode — connect FocusED Supabase env vars to enable live rankings"}
          </span>
          <Link href="/login" className="rounded bg-[var(--accent)] px-2.5 py-1 font-semibold text-[var(--accent-fg)]">
            sign in
          </Link>
        </div>
      )}

      <main className="rounded-xl border border-white/10">
        {loading ? (
          <p className="p-5 font-mono text-xs text-zinc-500">loading rankings…</p>
        ) : rows.length === 0 ? (
          <p className="p-5 font-mono text-xs text-zinc-500">
            no qualifying runs for this period yet{metric === "speed" ? " (needs ≥10 correct and ≥70% accuracy)" : ""}.
          </p>
        ) : (
          <div className="divide-y divide-white/[0.06] font-mono text-xs">
            {rows.map((r) => {
              const isMe = userId === r.user_id;
              const uBadges = badgesByUser.get(r.user_id) ?? [];
              return (
                <div
                  key={r.user_id}
                  className={`flex items-center justify-between gap-3 px-4 py-3 ${
                    isMe ? "bg-[color-mix(in_srgb,var(--accent)_10%,transparent)]" : ""
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="w-6 shrink-0 tabular-nums text-zinc-500">#{r.rank}</span>
                    {usernamesById[r.user_id] ? (
                      <Link href={`/u/${usernamesById[r.user_id]}`} className="truncate font-semibold text-zinc-100 hover:text-[var(--accent)]">
                        {r.display_name} {isMe && <span className="text-[var(--accent)]">(you)</span>}
                      </Link>
                    ) : (
                      <span className="truncate font-semibold text-zinc-100">
                        {r.display_name} {isMe && <span className="text-[var(--accent)]">(you)</span>}
                      </span>
                    )}
                    {uBadges.length > 0 && (
                      <span className="flex shrink-0 flex-wrap items-center gap-1">
                        {uBadges.map((b: StyledBadge) => (
                          <BadgePill key={b.id} badge={b} />
                        ))}
                      </span>
                    )}
                    <span className="hidden text-zinc-500 sm:inline">lv {r.level}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-4 tabular-nums">
                    <span className="text-zinc-400">{r.accuracy.toFixed(0)}%</span>
                    {metric === "speed" ? (
                      <span className="font-semibold text-[var(--accent)]">
                        {r.avg_sec_per_q != null ? `${r.avg_sec_per_q.toFixed(2)}s/q` : "—"}
                      </span>
                    ) : (
                      <span className="font-semibold text-[var(--accent)]">
                        {r.xp} xp · {r.tokens} t
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
