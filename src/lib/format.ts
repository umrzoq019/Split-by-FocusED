import type { RunRecord, SplitResult } from "@/types/split";

/** Formats milliseconds as MM:SS.cc (two-digit centiseconds) for jitter-free timers. */
export function formatTime(ms: number): string {
  const safe = Math.max(0, Math.round(ms));
  const totalCentiseconds = Math.floor(safe / 10);
  const centiseconds = totalCentiseconds % 100;
  const totalSeconds = Math.floor(totalCentiseconds / 100);
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60);

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${String(
    centiseconds
  ).padStart(2, "0")}`;
}

/** Formats a single question split concisely (e.g. "4.2s" or "1:04.2"). */
export function formatSplit(ms: number): string {
  const safe = Math.max(0, ms);
  const totalTenths = Math.round(safe / 100);
  if (totalTenths < 600) {
    return `${(totalTenths / 10).toFixed(1)}s`;
  }
  const tenths = totalTenths % 10;
  const totalSeconds = Math.floor(totalTenths / 10);
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60);
  return `${minutes}:${String(seconds).padStart(2, "0")}.${tenths}`;
}

/** Returns current UTC calendar date as YYYY-MM-DD. */
export function getUtcDateString(date: Date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Returns the previous UTC calendar date (YYYY-MM-DD) for a given YYYY-MM-DD string. */
export function getPreviousUtcDateString(utcDate: string): string {
  const [y, m, d] = utcDate.split("-").map(Number);
  const prev = new Date(Date.UTC(y, m - 1, d - 1));
  return getUtcDateString(prev);
}

/** Determines whether a split counts as "slow" for review filtering. */
export function isSlowSplit(split: SplitResult, averageSplitMs: number): boolean {
  const thresholdMs = Math.max(18_000, averageSplitMs * 1.35);
  return split.splitMs > thresholdMs;
}

/** Returns human-readable mode badge text (e.g. "Daily #2026-12-20" or "Sprint 10"). */
export function formatModeLabel(record: Pick<RunRecord, "mode" | "dailyDate" | "questionCount">): string {
  if (record.mode === "daily" && record.dailyDate) {
    return `Daily #${record.dailyDate}`;
  }
  return `Sprint ${record.questionCount}`;
}

/** Builds a compact Wordle-style challenge share string for Telegram, X, or Discord. */
export function buildChallengeText(record: RunRecord, streak: number): string {
  const modeLabel = formatModeLabel(record);
  const penaltySummary =
    record.penaltyCount > 0
      ? `+${record.penaltyTimeMs / 1000}s`
      : "clean";
  const grid = record.splits.map((s) => (s.correct ? "🟩" : "🟥")).join("");
  const streakPart = record.mode === "daily" && streak > 0 ? `  ·  ${streak}d streak` : "";
  const pbPart = record.isNewPb ? "  [NEW PB]" : "";

  return [
    `SPLIT · ${record.trackTitle} · ${modeLabel}${pbPart}`,
    `${formatTime(record.finalTimeMs)}  (${record.correctCount}/${record.questionCount} · ${penaltySummary})${streakPart}`,
    grid,
    `focused-edu.vercel.app`,
  ].join("\n");
}
