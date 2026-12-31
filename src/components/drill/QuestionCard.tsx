"use client";

import { memo } from "react";
import { Flag } from "lucide-react";
import type { DrillQuestion } from "@/types/drill";
import { displayAnswer } from "@/lib/drill/answer";
import { MathText } from "./MathText";
import { FormulaSheet } from "./FormulaSheet";
import { ReportButton } from "./ReportButton";

interface Props {
  q: DrillQuestion;
  sel: string | null;
  text: string;
  result: { correct: boolean } | null;
  flagged: boolean;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onSelect: (letter: string) => void;
  onText: (v: string) => void;
}

export const QuestionCard = memo(function QuestionCard({ q, sel, text, result, flagged, inputRef, onSelect, onText }: Props) {
  const letters = Object.keys(q.choices);
  return (
    <section
      data-protected
      onCopy={(e) => e.preventDefault()}
      onCut={(e) => e.preventDefault()}
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      className="animate-question-enter select-none space-y-4"
      key={q.id}
      >
      <div className="flex items-center gap-2 font-mono text-[11px] text-zinc-500">
        <span>{q.subtopic.toLowerCase()}</span>
        <span>·</span>
        <span>{q.difficulty.toLowerCase()}</span>
        {q.requires_figure && <span className="rounded bg-amber-500/15 px-1.5 text-amber-400">figure</span>}
        {flagged && <Flag className="h-3 w-3 text-amber-400" aria-label="flagged" />}
      </div>
      <p className="whitespace-pre-wrap text-[17px] leading-relaxed text-zinc-100"><MathText text={q.stem} /></p>

      {q.question_type === "mcq" ? (
        <div className={`grid gap-2 ${letters.every((l) => q.choices[l].length <= 24) ? "sm:grid-cols-2" : ""}`} role="radiogroup">
          {letters.map((l) => {
            const isSel = sel === l;
            const isAns = result && l === q.answer;
            const isBad = result && isSel && !result.correct;
            return (
              <button
                key={l}
                type="button"
                tabIndex={-1}
                role="radio"
                aria-checked={isSel}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => !result && onSelect(l)}
                className={`flex items-start gap-3 rounded-lg border px-3.5 py-2.5 text-left text-[15px] transition-colors ${
                  isAns
                    ? "border-[var(--accent)] bg-[color-mix(in_srgb,var(--accent)_12%,transparent)]"
                    : isBad
                      ? "border-red-500/70 bg-red-500/10"
                      : isSel
                        ? "border-white/40 bg-white/[0.07]"
                        : "border-white/10 bg-white/[0.02] hover:border-white/25"
                }`}
              >
                <span className="mt-0.5 font-mono text-xs text-zinc-500">
                  {l}
                </span>
                <span className="min-w-0 whitespace-pre-wrap break-words text-zinc-100"><MathText text={q.choices[l]} /></span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2">
          <input
            ref={inputRef}
            value={text}
            disabled={!!result}
            onChange={(e) => onText(e.target.value)}
            inputMode="text"
            autoComplete="off"
            spellCheck={false}
            placeholder="answer (e.g. 12, -3.5, 7/4)"
            aria-label="Student-produced response"
            className={`w-full rounded-lg border bg-black/30 px-3.5 py-2.5 font-mono text-lg text-zinc-100 outline-none placeholder:text-zinc-600 focus:border-white/40 ${
              result ? (result.correct ? "border-[var(--accent)]" : "border-red-500/70") : "border-white/10"
            }`}
          />
        </div>
      )}

      {result && (
        <p className={`font-mono text-sm ${result.correct ? "text-[var(--accent)]" : "text-red-400"}`}>
          {result.correct ? "correct" : "wrong"} · answer <MathText text={displayAnswer(q)} /> · <span className="text-zinc-500">enter → next</span>
        </p>
      )}
      {result && (q.explanation || q.desmos_tip || q.watch_out) && (
        <details data-explain className="rounded-lg border border-white/10 px-3.5 py-2 text-sm">
          <summary className="cursor-pointer font-mono text-xs text-zinc-500 focus-visible:outline focus-visible:outline-[var(--accent)]">
            explanation (e)
          </summary>
          <div className="space-y-2 pt-2 text-zinc-300">
            {q.explanation && <p className="whitespace-pre-wrap"><MathText text={q.explanation} /></p>}
            {q.desmos_tip && <p className="whitespace-pre-wrap"><b className="font-mono text-xs">desmos </b><MathText text={q.desmos_tip} /></p>}
            {q.watch_out && <p className="whitespace-pre-wrap"><b className="font-mono text-xs">watch out </b><MathText text={q.watch_out} /></p>}
          </div>
        </details>
      )}
      <FormulaSheet />
      {result && <ReportButton key={q.id} questionId={q.id} />}
    </section>
  );
});
