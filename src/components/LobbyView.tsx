"use client";

import Link from "next/link";
import { ArrowRight, CalendarDays, Flame, Lock, Zap } from "lucide-react";
import type {
  ComingSoonTrack,
  DailyBestEntry,
  GameMode,
  RunRecord,
  Track,
} from "@/types/split";
import { formatModeLabel, formatTime } from "@/lib/format";

interface LobbyViewProps {
  tracks: Track[];
  comingSoonTracks: ComingSoonTrack[];
  selectedTrack: Track;
  selectedMode: GameMode;
  utcDate: string | null;
  streak: number;
  todayEntry: DailyBestEntry | null;
  sprintBestMs: number | null;
  dailyBestMs: number | null;
  recentRuns: RunRecord[];
  onSelectTrack: (trackId: string) => void;
  onSelectMode: (mode: GameMode) => void;
  onStartRun: () => void;
}

export function LobbyView({
  tracks,
  comingSoonTracks,
  selectedTrack,
  selectedMode,
  utcDate,
  streak,
  todayEntry,
  sprintBestMs,
  dailyBestMs,
  recentRuns,
  onSelectTrack,
  onSelectMode,
  onStartRun,
}: LobbyViewProps) {
  const accent = selectedTrack.accent;

  return (
    <main className="flex flex-1 flex-col justify-center py-2 sm:py-4">
      <div className="mx-auto w-full max-w-2xl space-y-5 sm:space-y-5">
        {/* Intro */}
        <section className="space-y-1.5">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-500">
            Zero-login speed drills
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-50 sm:text-[34px]">
            Beat the clock.{" "}
            <span className="text-zinc-500">Don&apos;t miss.</span>
          </h1>
          <p className="max-w-lg text-sm leading-relaxed text-zinc-400">
            Race through exam-grade questions with per-question splits. Every wrong
            answer adds a{" "}
            <span className="font-mono font-medium text-red-400">
              +{selectedTrack.penaltySeconds}s
            </span>{" "}
            penalty—accuracy is speed.
          </p>
        </section>

        {/* Track selector */}
        <section className="space-y-2.5" aria-label="Select subject track">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
              Track
            </span>
            <span className="font-mono text-[11px] text-zinc-500">
              {selectedTrack.questions.length} verified questions
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {tracks.map((track) => {
              const active = track.id === selectedTrack.id;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => onSelectTrack(track.id)}
                  className="group relative flex flex-col justify-between rounded-2xl border p-3.5 text-left transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
                  style={{
                    backgroundColor: active
                      ? `color-mix(in srgb, ${track.accent} 8%, #111114)`
                      : "#111114",
                    borderColor: active
                      ? `color-mix(in srgb, ${track.accent} 48%, transparent)`
                      : "rgba(255,255,255,0.08)",
                  }}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: track.accent }}
                        aria-hidden="true"
                      />
                      <span className="text-sm font-semibold text-zinc-50 sm:text-[15px]">
                        {track.title}
                      </span>
                    </div>
                    <span
                      className="rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider"
                      style={{
                        backgroundColor: `color-mix(in srgb, ${track.accent} 16%, transparent)`,
                        color: track.accent,
                      }}
                    >
                      Active
                    </span>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <span className="text-xs text-zinc-400">{track.subtitle}</span>
                    <span className="font-mono text-[11px] text-zinc-500">
                      +{track.penaltySeconds}s
                    </span>
                  </div>
                </button>
              );
            })}

            {comingSoonTracks.map((track) => (
              <div
                key={track.id}
                aria-disabled="true"
                className="flex select-none flex-col justify-between rounded-2xl border border-white/[0.06] bg-[#0e0e11]/80 p-3.5 opacity-55"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Lock className="h-3 w-3 text-zinc-600" aria-hidden="true" />
                    <span className="text-sm font-medium text-zinc-300">
                      {track.title}
                    </span>
                  </div>
                  <span className="rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                    Soon
                  </span>
                </div>
                <span className="mt-2 text-xs text-zinc-500">{track.subtitle}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Mode selector */}
        <section className="space-y-2.5" aria-label="Select run mode">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
              Mode
            </span>
            {streak > 0 && (
              <span className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-emerald-400 tabular-nums">
                <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                {streak}d daily streak
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {/* Sprint 10 */}
            <button
              type="button"
              onClick={() => onSelectMode("sprint")}
              className="flex flex-col rounded-2xl border p-3.5 text-left transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
              style={{
                backgroundColor:
                  selectedMode === "sprint" ? "#17171c" : "#111114",
                borderColor:
                  selectedMode === "sprint"
                    ? `color-mix(in srgb, ${accent} 52%, transparent)`
                    : "rgba(255,255,255,0.08)",
              }}
              aria-pressed={selectedMode === "sprint"}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-50">
                  <Zap
                    className="h-4 w-4"
                    style={{
                      color: selectedMode === "sprint" ? accent : "#71717a",
                    }}
                    aria-hidden="true"
                  />
                  Sprint 10
                </span>
                <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
                  {sprintBestMs !== null ? `PB ${formatTime(sprintBestMs)}` : "No PB"}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                10 random questions. Pure speed run against your personal best.
              </p>
            </button>

            {/* Daily 5 */}
            <button
              type="button"
              onClick={() => onSelectMode("daily")}
              className="flex flex-col rounded-2xl border p-3.5 text-left transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
              style={{
                backgroundColor:
                  selectedMode === "daily" ? "#17171c" : "#111114",
                borderColor:
                  selectedMode === "daily"
                    ? `color-mix(in srgb, ${accent} 52%, transparent)`
                    : "rgba(255,255,255,0.08)",
              }}
              aria-pressed={selectedMode === "daily"}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-50">
                  <CalendarDays
                    className="h-4 w-4"
                    style={{
                      color: selectedMode === "daily" ? accent : "#71717a",
                    }}
                    aria-hidden="true"
                  />
                  Daily 5
                </span>
                <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
                  {utcDate ? `#${utcDate}` : "UTC seed"}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                {todayEntry ? (
                  <>
                    Played today · best{" "}
                    <span className="font-mono text-zinc-200 tabular-nums">
                      {formatTime(todayEntry.finalTimeMs)}
                    </span>{" "}
                    ({todayEntry.correctCount}/{todayEntry.questionCount})
                  </>
                ) : (
                  <>
                    Same 5 questions worldwide today.
                    {dailyBestMs !== null ? ` Best ${formatTime(dailyBestMs)}.` : " Build your streak."}
                  </>
                )}
              </p>
            </button>
          </div>
        </section>

        {/* Start button */}
        <section className="space-y-2.5 pt-0.5">
          <button
            type="button"
            onClick={onStartRun}
            className="group flex w-full items-center justify-between rounded-2xl px-6 py-3.5 text-base font-semibold text-zinc-950 transition-all duration-150 hover:brightness-105 active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 sm:py-4 sm:text-[17px]"
            style={{
              backgroundColor: accent,
              boxShadow: `0 0 32px color-mix(in srgb, ${accent} 24%, transparent)`,
            }}
          >
            <span className="flex items-center gap-2.5">
              <span>Start Run</span>
              <span className="hidden rounded-md bg-black/15 px-2 py-0.5 font-mono text-[11px] font-medium text-zinc-950/80 sm:inline">
                {selectedMode === "daily" ? "Daily 5" : "Sprint 10"}
              </span>
            </span>
            <span className="flex items-center gap-2">
              <kbd className="hidden rounded-md border border-black/15 bg-black/10 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-zinc-950/75 sm:inline">
                Enter
              </kbd>
              <ArrowRight
                className="h-5 w-5 transition-transform duration-150 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </span>
          </button>

          {/* Keycap hint footer */}
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 pt-1 font-mono text-[11px] text-zinc-500">
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-zinc-400">
                enter
              </kbd>
              /
              <kbd className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-zinc-400">
                space
              </kbd>
              start
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-zinc-400">
                1–4
              </kbd>
              /
              <kbd className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-zinc-400">
                A–D
              </kbd>
              answer
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-zinc-400">
                R
              </kbd>
              restart
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-zinc-400">
                esc
              </kbd>
              lobby
            </span>
          </div>
        </section>

        {/* Compact recent runs */}
        {recentRuns.length > 0 && (
          <section className="border-t border-white/[0.06] pt-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-600">
                Recent
              </span>
            </div>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
              {recentRuns.slice(0, 3).map((run) => (
                <div
                  key={run.id}
                  className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2 font-mono text-[11px] tabular-nums"
                >
                  <span className="truncate text-zinc-500">
                    {formatModeLabel(run)}
                  </span>
                  <span className="ml-2 shrink-0 text-zinc-200">
                    {formatTime(run.finalTimeMs)}
                    <span className="ml-1.5 text-zinc-500">
                      {run.correctCount}/{run.questionCount}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
        <Link
          href="/drill"
          className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 font-mono text-sm text-zinc-300 transition-colors hover:border-white/25 hover:text-zinc-50"
        >
          <span>SAT Math Drill · 1,000+ questions · time / questions / zen</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </main>
  );
}
