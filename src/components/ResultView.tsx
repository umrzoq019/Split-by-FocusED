"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Copy,
  Download,
  Flame,
  RotateCcw,
  Trophy,
} from "lucide-react";
import type { RunRecord, Track } from "@/types/split";
import {
  buildChallengeText,
  formatModeLabel,
  formatSplit,
  formatTime,
  isSlowSplit,
} from "@/lib/format";
import { downloadResultCard } from "@/lib/share-card";

const OPTION_LETTERS = ["A", "B", "C", "D"] as const;

interface ResultViewProps {
  record: RunRecord;
  track: Track;
  streak: number;
  onRunAgain: () => void;
  onGoLobby: () => void;
}

export function ResultView({
  record,
  track,
  streak,
  onRunAgain,
  onGoLobby,
}: ResultViewProps) {
  const [downloadState, setDownloadState] = useState<"idle" | "done" | "error">("idle");
  const [copyState, setCopyState] = useState<"idle" | "done" | "error">("idle");
  const [reviewOpen, setReviewOpen] = useState(false);
  const [showAllInReview, setShowAllInReview] = useState(false);

  const accent = track.accent;
  const maxSplitMs = useMemo(
    () => Math.max(12_000, ...record.splits.map((s) => s.splitMs)),
    [record.splits]
  );

  const flaggedSplits = useMemo(() => {
    return record.splits
      .map((split, index) => ({
        split,
        index,
        slow: isSlowSplit(split, record.averageSplitMs),
      }))
      .filter((item) => !item.split.correct || item.slow);
  }, [record.splits, record.averageSplitMs]);

  const allSplitItems = useMemo(
    () =>
      record.splits.map((split, index) => ({
        split,
        index,
        slow: isSlowSplit(split, record.averageSplitMs),
      })),
    [record.splits, record.averageSplitMs]
  );

  const displayedReviewItems = showAllInReview ? allSplitItems : flaggedSplits;

  async function handleCopyChallenge() {
    const text = buildChallengeText(record, streak);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }
      setCopyState("done");
      window.setTimeout(() => setCopyState("idle"), 2000);
    } catch {
      setCopyState("error");
      window.setTimeout(() => setCopyState("idle"), 2200);
    }
  }

  function handleDownloadCard() {
    const ok = downloadResultCard(record, track, streak);
    setDownloadState(ok ? "done" : "error");
    window.setTimeout(() => setDownloadState("idle"), 2200);
  }

  return (
    <main className="flex flex-1 flex-col justify-center py-2 sm:py-3">
      <div className="mx-auto w-full max-w-2xl space-y-3.5 sm:space-y-4">
        {/* Screenshot-ready Result Card */}
        <section
          className="relative overflow-hidden rounded-[26px] border border-white/10 bg-[#0e0e12] p-5 sm:p-6"
          style={{
            boxShadow: `0 24px 64px rgba(0,0,0,0.55), 0 0 80px color-mix(in srgb, ${accent} 9%, transparent)`,
          }}
          aria-label="Run result card"
        >
          {/* Top accent stripe */}
          <div
            className="absolute inset-x-0 top-0 h-[3px]"
            style={{ backgroundColor: accent }}
            aria-hidden="true"
          />

          {/* Subtle corner radial glow */}
          <div
            className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full opacity-20 blur-3xl"
            style={{ backgroundColor: accent }}
            aria-hidden="true"
          />

          {/* Card header */}
          <div className="relative flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-mono text-base font-bold tracking-[0.14em] text-zinc-50 sm:text-lg">
                SPLIT
              </span>
              <span className="rounded-full border border-white/12 bg-white/[0.05] px-2 py-0.5 text-[10px] font-medium text-zinc-400">
                by FocusED
              </span>
            </div>

            <span
              className="rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] sm:text-[11px]"
              style={{
                borderColor: `color-mix(in srgb, ${accent} 38%, transparent)`,
                backgroundColor: `color-mix(in srgb, ${accent} 12%, transparent)`,
                color: accent,
              }}
            >
              {formatModeLabel(record)}
            </span>
          </div>

          {/* Track + NEW PB */}
          <div className="relative mt-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm sm:text-base">
              <span className="font-semibold text-zinc-200">{record.trackTitle}</span>
              <span className="text-zinc-700">·</span>
              <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                {record.mode === "daily" ? "Global Seed" : "Random Sprint"}
              </span>
            </div>

            {record.isNewPb && (
              <span className="inline-flex items-center gap-1 rounded-full bg-zinc-50 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-950">
                <Trophy className="h-3 w-3" aria-hidden="true" />
                NEW PB
              </span>
            )}
          </div>

          {/* Hero final adjusted time */}
          <div className="relative mt-1.5">
            <div className="font-mono text-[48px] font-bold leading-none tracking-tight text-white tabular-nums sm:text-[64px]">
              {formatTime(record.finalTimeMs)}
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs tabular-nums">
              <span className="text-zinc-500">
                RAW <span className="text-zinc-300">{formatTime(record.rawTimeMs)}</span>
              </span>
              <span className="text-zinc-700">·</span>
              {record.penaltyCount > 0 ? (
                <span className="text-red-400">
                  +{record.penaltyTimeMs / 1000}s PENALTY ({record.penaltyCount}×)
                </span>
              ) : (
                <span style={{ color: accent }}>CLEAN RUN · 0 PENALTIES</span>
              )}
            </div>
          </div>

          {/* 4-column stat strip */}
          <div className="relative mt-4 grid grid-cols-2 divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.07] bg-[#141419] sm:grid-cols-4 sm:divide-x">
            <div className="flex flex-col items-center justify-center border-b border-r border-white/[0.06] px-3 py-3 sm:border-b-0 sm:border-r-0">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
                Accuracy
              </span>
              <span
                className="mt-0.5 font-mono text-lg font-bold tabular-nums sm:text-xl"
                style={{
                  color:
                    record.correctCount === record.questionCount ? accent : "#fafafa",
                }}
              >
                {record.correctCount}/{record.questionCount}
              </span>
            </div>

            <div className="flex flex-col items-center justify-center border-b border-white/[0.06] px-3 py-3 sm:border-b-0">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
                Avg Split
              </span>
              <span className="mt-0.5 font-mono text-lg font-bold text-zinc-50 tabular-nums sm:text-xl">
                {formatSplit(record.averageSplitMs)}
              </span>
            </div>

            <div className="flex flex-col items-center justify-center border-r border-white/[0.06] px-3 py-3 sm:border-r-0">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
                Fastest
              </span>
              <span className="mt-0.5 font-mono text-lg font-bold text-zinc-50 tabular-nums sm:text-xl">
                {record.fastestCorrectSplitMs !== null
                  ? formatSplit(record.fastestCorrectSplitMs)
                  : "—"}
              </span>
            </div>

            <div className="flex flex-col items-center justify-center px-3 py-3">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
                Streak
              </span>
              <span
                className="mt-0.5 inline-flex items-center gap-1 font-mono text-lg font-bold tabular-nums sm:text-xl"
                style={{ color: streak > 0 ? accent : "#a1a1aa" }}
              >
                {streak > 0 && <Flame className="h-4 w-4" aria-hidden="true" />}
                {streak}d
              </span>
            </div>
          </div>

          {/* Split bar visualization */}
          <div className="relative mt-3.5 rounded-2xl border border-white/[0.07] bg-[#09090d] p-3.5 sm:p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-zinc-500">
              <span>Split Timeline</span>
              <div className="flex items-center gap-3 text-[10px] normal-case tracking-normal text-zinc-400">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: accent }}
                    aria-hidden="true"
                  />
                  Correct
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2 w-2 rounded-full bg-red-500"
                    aria-hidden="true"
                  />
                  +{record.penaltySecondsPerMiss}s
                </span>
              </div>
            </div>

            <div className="flex h-28 items-end justify-between gap-1 pt-4 sm:h-30 sm:gap-2.5">
              {record.splits.map((split, idx) => {
                const heightPct = Math.max(
                  14,
                  Math.min(100, Math.round((split.splitMs / maxSplitMs) * 100))
                );
                return (
                  <div
                    key={`${split.questionId}-${idx}`}
                    className="flex h-full min-w-0 flex-1 flex-col items-center justify-end"
                    title={`Q${idx + 1}: ${formatSplit(split.splitMs)}${
                      split.correct ? " (correct)" : ` (wrong, +${record.penaltySecondsPerMiss}s)`
                    }`}
                  >
                    <span
                      className={`mb-1 whitespace-nowrap font-mono text-[9px] font-medium tracking-tighter tabular-nums sm:text-[10px] sm:tracking-normal ${
                        split.correct ? "text-zinc-400" : "text-red-300"
                      }`}
                    >
                      {formatSplit(split.splitMs).replace("s", "")}
                    </span>
                    <div className="flex w-full flex-1 items-end justify-center">
                      <div
                        className="w-full max-w-[38px] rounded-t-md transition-all duration-300"
                        style={{
                          height: `${heightPct}%`,
                          backgroundColor: split.correct ? accent : "#ef4444",
                          boxShadow: split.correct
                            ? `inset 0 2px 0 rgba(255,255,255,0.22)`
                            : `inset 0 2px 0 rgba(255,255,255,0.18)`,
                        }}
                      />
                    </div>
                    <span className="mt-1.5 font-mono text-[9px] font-semibold text-zinc-600 sm:text-[10px]">
                      Q{idx + 1}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Card footer */}
          <div className="relative mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3.5 font-mono text-[11px]">
            <span className="font-semibold text-zinc-400">
              focused-edu.vercel.app
            </span>
            <span className="text-[10px] uppercase tracking-[0.14em] text-zinc-600">
              Timed Exam Drills
            </span>
          </div>
        </section>

        {/* Action buttons */}
        <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <button
            type="button"
            onClick={handleDownloadCard}
            className="flex items-center justify-center gap-2 rounded-2xl border border-white/12 bg-[#141419] px-4 py-3.5 text-sm font-medium text-zinc-100 transition-colors hover:border-white/25 hover:bg-[#1b1b22] active:scale-[0.985]"
          >
            {downloadState === "done" ? (
              <>
                <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                <span>Saved PNG</span>
              </>
            ) : (
              <>
                <Download className="h-4 w-4 text-zinc-300" aria-hidden="true" />
                <span>{downloadState === "error" ? "Export failed" : "Download PNG"}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleCopyChallenge}
            className="flex items-center justify-center gap-2 rounded-2xl border border-white/12 bg-[#141419] px-4 py-3.5 text-sm font-medium text-zinc-100 transition-colors hover:border-white/25 hover:bg-[#1b1b22] active:scale-[0.985]"
          >
            {copyState === "done" ? (
              <>
                <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 text-zinc-300" aria-hidden="true" />
                <span>{copyState === "error" ? "Copy failed" : "Copy Challenge"}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onRunAgain}
            className="flex items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-sm font-semibold text-zinc-950 transition-all hover:brightness-105 active:scale-[0.985]"
            style={{ backgroundColor: accent }}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Run Again</span>
          </button>

          <button
            type="button"
            onClick={onGoLobby}
            className="flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-[#111114] px-4 py-3.5 text-sm font-medium text-zinc-300 transition-colors hover:border-white/20 hover:bg-[#17171c] hover:text-zinc-100 active:scale-[0.985]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Lobby</span>
          </button>
        </section>

        {/* Review Mistakes Accordion */}
        <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111114]">
          <button
            type="button"
            onClick={() => setReviewOpen((prev) => !prev)}
            className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-white/[0.02]"
            aria-expanded={reviewOpen}
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-sm font-semibold text-zinc-100">
                Review Mistakes
              </span>
              <span
                className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                  flaggedSplits.length > 0
                    ? "border border-red-500/25 bg-red-500/10 text-red-300"
                    : "border border-emerald-500/25 bg-emerald-500/10 text-emerald-300"
                }`}
              >
                {flaggedSplits.length > 0
                  ? `${flaggedSplits.length} missed / slow`
                  : "Clean & fast"}
              </span>
            </div>
            <ChevronDown
              className={`h-4 w-4 text-zinc-500 transition-transform duration-200 ${
                reviewOpen ? "rotate-180" : ""
              }`}
              aria-hidden="true"
            />
          </button>

          {reviewOpen && (
            <div className="border-t border-white/[0.07] px-5 py-4">
              {flaggedSplits.length > 0 && (
                <div className="mb-3 flex items-center justify-between text-xs text-zinc-500">
                  <span>
                    Showing{" "}
                    {showAllInReview
                      ? `all ${allSplitItems.length} questions`
                      : `${flaggedSplits.length} missed or slow question${
                          flaggedSplits.length === 1 ? "" : "s"
                        }`}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowAllInReview((prev) => !prev)}
                    className="font-mono text-[11px] text-zinc-400 underline-offset-4 hover:text-zinc-200 hover:underline"
                  >
                    {showAllInReview ? "Only missed/slow" : "Show all"}
                  </button>
                </div>
              )}

              {displayedReviewItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 py-4 text-center">
                  <p className="text-sm text-zinc-300">
                    Zero misses and no slow splits on this run.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowAllInReview(true)}
                    className="font-mono text-xs text-zinc-400 underline underline-offset-4 hover:text-zinc-200"
                  >
                    Inspect all {allSplitItems.length} questions anyway
                  </button>
                </div>
              ) : (
                <ul className="space-y-3">
                  {displayedReviewItems.map(({ split, index, slow }) => (
                    <li
                      key={`${split.questionId}-${index}`}
                      className="rounded-xl border border-white/[0.07] bg-[#0b0b0e] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider">
                        <div className="flex items-center gap-2">
                          <span className="text-zinc-400">
                            Q{index + 1} · {split.topic}
                          </span>
                          {!split.correct ? (
                            <span className="rounded bg-red-500/15 px-1.5 py-0.5 font-semibold text-red-300">
                              Missed +{record.penaltySecondsPerMiss}s
                            </span>
                          ) : slow ? (
                            <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-semibold text-amber-300">
                              Slow
                            </span>
                          ) : (
                            <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-semibold text-emerald-300">
                              Clean
                            </span>
                          )}
                        </div>
                        <span className="text-zinc-500 tabular-nums">
                          {formatSplit(split.splitMs)}
                        </span>
                      </div>

                      <p className="mt-2 text-sm leading-snug text-zinc-100">
                        {split.prompt}
                      </p>

                      <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs">
                        {!split.correct && (
                          <span className="text-red-400">
                            You: {OPTION_LETTERS[split.selectedIndex]} (
                            {split.options[split.selectedIndex]})
                          </span>
                        )}
                        <span style={{ color: accent }}>
                          Answer: {OPTION_LETTERS[split.answerIndex]} (
                          {split.options[split.answerIndex]})
                        </span>
                      </div>

                      <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                        {split.explanation}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>

        {/* Quiet shortcut footer */}
        <div className="flex items-center justify-center gap-4 pb-2 font-mono text-[11px] text-zinc-600">
          <span>
            <kbd className="rounded border border-white/10 px-1.5 py-0.5 text-[10px] text-zinc-500">
              R
            </kbd>{" "}
            run again
          </span>
          <span>
            <kbd className="rounded border border-white/10 px-1.5 py-0.5 text-[10px] text-zinc-500">
              esc
            </kbd>{" "}
            lobby
          </span>
        </div>
      </div>
    </main>
  );
}
