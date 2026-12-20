"use client";

import { ArrowLeft, ArrowRight, Check, RotateCcw, X } from "lucide-react";
import type { GameMode, Question, SplitResult, Track } from "@/types/split";
import { formatSplit, formatTime } from "@/lib/format";

const OPTION_LETTERS = ["A", "B", "C", "D"] as const;

export interface ActiveFeedback {
  selectedIndex: number;
  correct: boolean;
  penaltySeconds: number;
  splitMs: number;
  /** Timestamp (performance.now()) when Enter/Continue unlocks after a wrong answer. */
  unlockAtMs: number;
  nonce: number;
}

interface ActiveRunViewProps {
  track: Track;
  mode: GameMode;
  dailyDate: string | null;
  questions: Question[];
  currentIndex: number;
  splits: SplitResult[];
  elapsedRawMs: number;
  currentSplitMs: number;
  penaltyCount: number;
  feedback: ActiveFeedback | null;
  onSelectAnswer: (optionIndex: number) => void;
  onContinue: () => void;
  onRestart: () => void;
  onExit: () => void;
}

export function ActiveRunView({
  track,
  mode,
  dailyDate,
  questions,
  currentIndex,
  splits,
  elapsedRawMs,
  currentSplitMs,
  penaltyCount,
  feedback,
  onSelectAnswer,
  onContinue,
  onRestart,
  onExit,
}: ActiveRunViewProps) {
  const question = questions[currentIndex];
  const accent = track.accent;
  const totalQuestions = questions.length;
  const penaltyMsTotal = penaltyCount * track.penaltySeconds * 1000;
  const displayAdjustedMs = elapsedRawMs + penaltyMsTotal;
  const isWrongPaused = feedback !== null && !feedback.correct;
  const isLastQuestion = currentIndex === totalQuestions - 1;

  const flashClass =
    feedback === null
      ? ""
      : feedback.correct
      ? "animate-correct-flash"
      : "animate-wrong-flash";

  return (
    <main className="flex flex-1 flex-col justify-center py-3 sm:py-6">
      <div className="mx-auto w-full max-w-2xl space-y-5 sm:space-y-6">
        {/* Top telemetry bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Progress dots + counter */}
          <div className="flex items-center gap-3">
            <div
              className="flex items-center gap-1.5"
              role="progressbar"
              aria-valuemin={1}
              aria-valuemax={totalQuestions}
              aria-valuenow={currentIndex + 1}
              aria-label="Run progress"
            >
              {questions.map((q, idx) => {
                const split = splits[idx];
                const isCurrent = idx === currentIndex && !split;
                let bg = "rgba(255,255,255,0.1)";
                let width = "w-2 sm:w-2.5";

                if (split) {
                  bg = split.correct ? accent : "#ef4444";
                } else if (isCurrent) {
                  bg = accent;
                  width = "w-5 sm:w-6";
                }

                return (
                  <span
                    key={q.id}
                    className={`h-2 rounded-full transition-all duration-200 ${width}`}
                    style={{ backgroundColor: bg }}
                  />
                );
              })}
            </div>
            <span className="font-mono text-xs font-medium text-zinc-400 tabular-nums">
              {currentIndex + 1} / {totalQuestions}
            </span>
          </div>

          {/* Quick controls */}
          <div className="flex items-center gap-1.5">
            <span className="mr-1 hidden font-mono text-[11px] text-zinc-600 sm:inline">
              {mode === "daily" && dailyDate ? `Daily #${dailyDate}` : `Sprint ${totalQuestions}`}
            </span>
            <button
              type="button"
              onClick={onRestart}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 font-mono text-[11px] text-zinc-400 transition-colors hover:border-white/20 hover:bg-white/[0.07] hover:text-zinc-100"
              title="Restart run (R)"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">R</span>
            </button>
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 font-mono text-[11px] text-zinc-400 transition-colors hover:border-white/20 hover:bg-white/[0.07] hover:text-zinc-100"
              title="Return to lobby (Esc)"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Esc</span>
            </button>
          </div>
        </div>

        {/* Live monospace clock + current split */}
        <div className="relative flex flex-col items-center justify-center rounded-2xl border border-white/[0.07] bg-[#0e0e12]/90 px-5 py-5 sm:flex-row sm:justify-between sm:py-4">
          <div className="relative flex items-baseline gap-2.5">
            <span
              className="font-mono text-4xl font-bold tracking-tight tabular-nums transition-colors duration-150 sm:text-5xl"
              style={{
                color: isWrongPaused ? "#f87171" : "#fafafa",
              }}
              aria-live="off"
            >
              {formatTime(displayAdjustedMs)}
            </span>

            {/* Floating +10s penalty animation */}
            {isWrongPaused && (
              <span
                key={`penalty-${feedback.nonce}`}
                className="animate-penalty-float pointer-events-none absolute -top-2 left-1/2 z-20 whitespace-nowrap rounded-full border border-red-400/40 bg-red-500/20 px-2.5 py-0.5 font-mono text-sm font-bold text-red-300 backdrop-blur-sm"
              >
                +{feedback.penaltySeconds}s
              </span>
            )}
          </div>

          <div className="mt-2 flex items-center gap-4 font-mono text-xs tabular-nums sm:mt-0 sm:flex-col sm:items-end sm:gap-1">
            <div className="flex items-center gap-1.5">
              <span className="text-zinc-500">SPLIT</span>
              <span className="min-w-[3.4rem] text-right font-semibold text-zinc-200">
                +{formatSplit(currentSplitMs)}
              </span>
            </div>
            {penaltyCount > 0 ? (
              <div className="flex items-center gap-1.5 text-red-400">
                <span>PENALTY</span>
                <span className="font-semibold">
                  +{penaltyCount * track.penaltySeconds}s
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-zinc-600">
                <span>CLEAN</span>
                <span className="font-semibold">0s</span>
              </div>
            )}
          </div>
        </div>

        {/* Question card */}
        <section
          key={`${question.id}-${currentIndex}`}
          className={`animate-question-enter relative rounded-3xl border border-white/[0.08] bg-[#111114] p-5 sm:p-7 ${flashClass}`}
        >
          {/* Meta row */}
          <div className="mb-4 flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.14em]">
            <div className="flex items-center gap-2 text-zinc-500">
              <span>{question.topic}</span>
              <span className="text-zinc-700">·</span>
              <span
                className={
                  question.difficulty === "hard"
                    ? "text-amber-400/90"
                    : question.difficulty === "medium"
                    ? "text-zinc-400"
                    : "text-emerald-400/80"
                }
              >
                {question.difficulty}
              </span>
            </div>
            <span className="text-zinc-600">+{track.penaltySeconds}s miss</span>
          </div>

          {/* Prompt */}
          <h2 className="text-lg font-medium leading-snug tracking-[-0.01em] text-zinc-50 tabular-nums sm:text-[22px] sm:leading-[1.4]">
            {question.prompt}
          </h2>

          {/* Options */}
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {question.options.map((opt, idx) => {
              const isSelected = feedback?.selectedIndex === idx;
              const isCorrectOption = idx === question.answerIndex;
              const disabled = feedback !== null;

              let borderColor = "rgba(255,255,255,0.09)";
              let bgColor = "rgba(255,255,255,0.025)";
              let textColor = "#f4f4f5";
              let badgeBg = "rgba(255,255,255,0.06)";
              let badgeColor = "#a1a1aa";

              if (feedback !== null) {
                if (isCorrectOption) {
                  borderColor = `color-mix(in srgb, ${accent} 70%, transparent)`;
                  bgColor = `color-mix(in srgb, ${accent} 14%, #111114)`;
                  textColor = "#ecfdf5";
                  badgeBg = accent;
                  badgeColor = "#09090b";
                } else if (isSelected && !feedback.correct) {
                  borderColor = "rgba(239, 68, 68, 0.72)";
                  bgColor = "rgba(239, 68, 68, 0.14)";
                  textColor = "#fee2e2";
                  badgeBg = "#ef4444";
                  badgeColor = "#ffffff";
                } else {
                  bgColor = "rgba(255,255,255,0.01)";
                  textColor = "#52525b";
                  badgeColor = "#3f3f46";
                }
              }

              return (
                <button
                  key={`${question.id}-${idx}`}
                  type="button"
                  disabled={disabled}
                  onClick={() => onSelectAnswer(idx)}
                  className={`group flex min-h-[60px] w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30 ${
                    !disabled
                      ? "hover:border-white/25 hover:bg-white/[0.06] active:scale-[0.985]"
                      : "cursor-default"
                  }`}
                  style={{
                    borderColor,
                    backgroundColor: bgColor,
                    color: textColor,
                  }}
                >
                  <div className="flex items-center gap-3.5">
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold transition-colors"
                      style={{
                        backgroundColor: badgeBg,
                        color: badgeColor,
                      }}
                    >
                      {OPTION_LETTERS[idx]}
                    </span>
                    <span className="text-[15px] font-medium tabular-nums sm:text-base">
                      {opt}
                    </span>
                  </div>

                  {feedback !== null && isCorrectOption && (
                    <Check
                      className="h-4.5 w-4.5 shrink-0"
                      style={{ color: accent }}
                      aria-hidden="true"
                    />
                  )}
                  {feedback !== null && isSelected && !feedback.correct && (
                    <X
                      className="h-4.5 w-4.5 shrink-0 text-red-400"
                      aria-hidden="true"
                    />
                  )}
                  {feedback === null && (
                    <span className="hidden font-mono text-[10px] text-zinc-600 transition-colors group-hover:text-zinc-400 sm:inline">
                      {idx + 1}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Explanation reveal when wrong */}
          {isWrongPaused && (
            <div className="mt-5 rounded-2xl border border-red-500/25 bg-red-500/[0.06] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-red-300">
                  +{feedback.penaltySeconds}s penalty · answer was{" "}
                  {OPTION_LETTERS[question.answerIndex]} ({question.options[question.answerIndex]})
                </span>
                <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  Timer paused to review
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-zinc-300">
                {question.explanation}
              </p>
              <button
                type="button"
                onClick={onContinue}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-50 px-4 py-3 text-sm font-semibold text-zinc-950 transition-colors hover:bg-white active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 sm:w-auto sm:px-5"
              >
                <span>{isLastQuestion ? "See results" : "Next question"}</span>
                <kbd className="hidden rounded border border-black/15 bg-black/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-zinc-900 sm:inline">
                  Enter
                </kbd>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </section>

        {/* Quiet keyboard hint */}
        <div className="hidden items-center justify-center gap-4 font-mono text-[11px] text-zinc-600 sm:flex">
          <span>
            <kbd className="rounded border border-white/10 px-1.5 py-0.5 text-[10px] text-zinc-500">
              1–4
            </kbd>{" "}
            or{" "}
            <kbd className="rounded border border-white/10 px-1.5 py-0.5 text-[10px] text-zinc-500">
              A–D
            </kbd>{" "}
            answer
          </span>
          <span>
            <kbd className="rounded border border-white/10 px-1.5 py-0.5 text-[10px] text-zinc-500">
              Enter
            </kbd>{" "}
            continue on miss
          </span>
        </div>
      </div>
    </main>
  );
}
