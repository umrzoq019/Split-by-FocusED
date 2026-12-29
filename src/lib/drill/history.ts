"use client";

import type { User } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase/client";
import { normalizeDifficulty, normalizeMode } from "@/lib/drill/xp";

export interface SplitProfile {
  id: string;
  display_name: string;
  avatar_url: string | null;
  is_banned?: boolean;
  xp: number;
  tokens: number;
  level: number;
  total_answered: number;
  total_correct: number;
  current_streak: number;
  longest_streak: number;
  last_active_date: string | null;
}

export interface SplitSession {
  id: string;
  mode: string;
  difficulty: string;
  domain: string;
  subtopic: string;
  format: string;
  answered: number;
  correct: number;
  elapsed_ms: number;
  avg_ms: number;
  accuracy: number;
  xp_earned: number;
  tokens_earned: number;
  subtopic_stats: { name: string; correct: number; total: number }[];
  created_at: string;
}

export interface LeaderboardRow {
  rank: number;
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  level: number;
  xp: number;
  tokens: number;
  total_correct: number;
  total_answered: number;
  accuracy: number;
  avg_sec_per_q: number | null;
  current_streak: number;
}

export type LbPeriod = "daily" | "weekly" | "monthly" | "all_time";
export type LbMetric = "xp" | "speed";
export type LbMode = "all" | "time" | "questions" | "zen" | "retry";
export const LB_PAGE = 25;

const LOCAL_KEY = "split_local_sessions_v1";
const PENDING_KEY = "split_pending_run_v1";

/** Saves the last guest run (under 24h old) to the account that just signed in. Runs once. */
export async function claimPendingRun(user: User): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(PENDING_KEY);
    localStorage.removeItem(PENDING_KEY); // remove first so parallel callers cannot double-post
  } catch {}
  if (!raw) return;
  try {
    const { at, payload } = JSON.parse(raw) as { at: number; payload: Record<string, unknown> };
    if (Date.now() - at > 86_400_000) return;
    await ensureSplitProfile(user);
    const { error } = await sb.from("split_sessions").insert({ ...payload, user_id: user.id });
    // 23514 = rejected as impossible: do not retry that one
    if (error && error.code !== "23514") localStorage.setItem(PENDING_KEY, raw);
  } catch {}
}

export function defaultDisplayName(user: User): string {
  const meta = user.user_metadata ?? {};
  const fromMeta = String(meta.full_name || meta.name || "").trim();
  if (fromMeta) return fromMeta;
  const email = user.email ?? "";
  return email.includes("@") ? email.split("@")[0] : "Scholar";
}

export async function ensureSplitProfile(user: User): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  await sb.from("split_profiles").upsert(
    {
      id: user.id,
      display_name: defaultDisplayName(user),
      avatar_url: (user.user_metadata?.avatar_url as string | undefined) ?? null,
    },
    { onConflict: "id", ignoreDuplicates: true }
  );
}

export type SaveFailReason = "suspended" | "too_fast" | "error";

/** Turns the server's session-guard errors into a reason the results banner can explain. */
export function saveFailReason(message: string | null | undefined): SaveFailReason {
  const msg = (message ?? "").toLowerCase();
  if (msg.includes("account suspended")) return "suspended";
  if (msg.includes("too fast")) return "too_fast";
  return "error";
}

export async function recordSession(input: {
  mode: string;
  difficulty: string;
  domain: string;
  subtopic: string;
  format: string;
  answered: number;
  correct: number;
  elapsedMs: number;
  bySub: { name: string; correct: number; total: number }[];
}): Promise<{
  savedRemote: boolean;
  xpEarned?: number;
  tokensEarned?: number;
  signedIn: boolean;
  reason?: SaveFailReason;
}> {
  const payload = {
    mode: normalizeMode(input.mode),
    difficulty: normalizeDifficulty(input.difficulty),
    domain: input.domain || "all",
    subtopic: input.subtopic || "all",
    format: input.format || "all",
    answered: Math.max(0, Math.round(input.answered)),
    correct: Math.max(0, Math.round(input.correct)),
    elapsed_ms: Math.max(0, Math.round(input.elapsedMs)),
    daily_date: input.mode === "daily" ? new Date().toISOString().slice(0, 10) : null,
    subtopic_stats: input.bySub ?? [],
  };

  if (payload.answered <= 0) return { savedRemote: false, signedIn: false };

  // Always keep a lightweight local history for guest mode
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    const prev: SplitSession[] = raw ? JSON.parse(raw) : [];
    const avgMs = payload.answered ? payload.elapsed_ms / payload.answered : 0;
    const acc = payload.answered ? Math.round((payload.correct / payload.answered) * 1000) / 10 : 0;
    prev.unshift({
      id: `local-${Date.now()}`,
      ...payload,
      avg_ms: avgMs,
      accuracy: acc,
      xp_earned: 0,
      tokens_earned: 0,
      created_at: new Date().toISOString(),
    });
    localStorage.setItem(LOCAL_KEY, JSON.stringify(prev.slice(0, 50)));
  } catch {
    // ignore storage quota errors
  }

  const sb = getSupabase();
  if (!sb) return { savedRemote: false, signedIn: false };
  const { data: userRes } = await sb.auth.getUser();
  const user = userRes.user;
  if (!user) {
    // keep the latest guest run so it can be saved after sign-in
    try {
      localStorage.setItem(PENDING_KEY, JSON.stringify({ at: Date.now(), payload }));
    } catch {}
    return { savedRemote: false, signedIn: false };
  }

  await ensureSplitProfile(user);
  const { data, error } = await sb
    .from("split_sessions")
    .insert({ user_id: user.id, ...payload })
    .select("xp_earned, tokens_earned")
    .single();

  if (error || !data) return { savedRemote: false, signedIn: true, reason: saveFailReason(error?.message) };
  return {
    savedRemote: true,
    xpEarned: Number(data.xp_earned ?? 0),
    tokensEarned: Number(data.tokens_earned ?? 0),
    signedIn: true,
  };
}

export function getLocalSessions(): SplitSession[] {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    return raw ? (JSON.parse(raw) as SplitSession[]) : [];
  } catch {
    return [];
  }
}

export async function fetchProfileAndSessions(): Promise<{
  user: User | null;
  profile: SplitProfile | null;
  sessions: SplitSession[];
}> {
  const sb = getSupabase();
  if (!sb) return { user: null, profile: null, sessions: getLocalSessions() };
  const { data: userRes } = await sb.auth.getUser();
  const user = userRes.user;
  if (!user) return { user: null, profile: null, sessions: getLocalSessions() };

  await claimPendingRun(user);
  await ensureSplitProfile(user);
  const [{ data: profile }, { data: sessions }] = await Promise.all([
    sb.from("split_profiles").select("*").eq("id", user.id).single(),
    sb
      .from("split_sessions")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(30),
  ]);

  return {
    user,
    profile: (profile as SplitProfile) ?? null,
    sessions: (sessions as SplitSession[]) ?? [],
  };
}

export async function fetchLeaderboard(
  period: LbPeriod,
  metric: LbMetric,
  mode: LbMode = "all",
  page = 0
): Promise<{ rows: LeaderboardRow[]; live: boolean; userId: string | null; hasNext: boolean }> {
  const sb = getSupabase();
  if (!sb) return { rows: [], live: false, userId: null, hasNext: false };
  const [{ data: userRes }, v2] = await Promise.all([
    sb.auth.getUser(),
    // one extra row tells us whether a next page exists
    sb.rpc("split_get_leaderboard_v2", { p_period: period, p_metric: metric, p_mode: mode, p_limit: LB_PAGE + 1, p_offset: page * LB_PAGE }),
  ]);
  let { data, error } = v2;
  // before split_phase4.sql is applied only the unfiltered first page exists
  if (error && mode === "all" && page === 0) {
    ({ data, error } = await sb.rpc("split_get_leaderboard", { p_period: period, p_metric: metric, p_limit: LB_PAGE }));
  }
  if (error || !data) return { rows: [], live: true, userId: userRes.user?.id ?? null, hasNext: false };
  return {
    hasNext: (data as LeaderboardRow[]).length > LB_PAGE,
    rows: (data as LeaderboardRow[]).slice(0, LB_PAGE).map((r) => ({
      ...r,
      rank: Number(r.rank),
      xp: Number(r.xp),
      tokens: Number(r.tokens),
      total_correct: Number(r.total_correct),
      total_answered: Number(r.total_answered),
      accuracy: Number(r.accuracy),
      avg_sec_per_q: r.avg_sec_per_q == null ? null : Number(r.avg_sec_per_q),
    })),
    live: true,
    userId: userRes.user?.id ?? null,
  };
}
