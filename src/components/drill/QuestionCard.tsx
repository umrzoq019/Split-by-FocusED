"use client";

import { memo } from "react";
import { Flag } from "lucide-react";
import type { DrillQuestion } from "@/types/drill";
import { displayAnswer } from "@/lib/drill/answer";

interface Props {
  q: DrillQuestion;
  sel: string | null;
  text: string;
  result: { correct: boolean } | null;
  flagged: boolean;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onSelect: (letter: string) => void;
  onText: (v: string) => void;
  onHover: () => void;
}

export const QuestionCard = memo(function QuestionCard({ q, sel, text, result, flagged, inputRef, onSelect, onText, onHover }: Props) {
  const letters = Object.keys(q.choices);
  return (
    <section className="animate-question-enter space-y-4" key={q.id} onMouseEnter={onHover}>
      <div className="flex items-center gap-2 font-mono text-[11px] text-zinc-500">
        <span>{q.subtopic.toLowerCase()}</span>
        <span>·</span>
        <span>{q.difficulty.toLowerCase()}</span>
        {q.requires_figure && <span className="rounded bg-amber-500/15 px-1.5 text-amber-400">figure</span>}
        {flagged && <Flag className="h-3 w-3 text-amber-400" aria-label="flagged" />}
      </div>
      <p className="whitespace-pre-wrap text-[17px] leading-relaxed text-zinc-100">{q.stem}</p>

      {q.question_type === "mcq" ? (
        <div className="grid gap-2" role="radiogroup">
          {letters.map((l, i) => {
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
                onMouseEnter={onHover}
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
                  <span className="text-zinc-700">/{i + 1}</span>
                </span>
                <span className="whitespace-pre-wrap text-zinc-100">{q.choices[l]}</span>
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
            onFocus={onHover}
            inputMode="text"
            autoComplete="off"
            spellCheck={false}
            placeholder="answer (e.g. 12, -3.5, 7/4)"
            aria-label="Student-produced response"
            className={`w-full rounded-lg border bg-black/30 px-3.5 py-2.5 font-mono text-lg text-zinc-100 outline-none placeholder:text-zinc-700 focus:border-white/40 ${
              result ? (result.correct ? "border-[var(--accent)]" : "border-red-500/70") : "border-white/10"
            }`}
          />
        </div>
      )}

      {result && (
        <p className={`font-mono text-sm ${result.correct ? "text-[var(--accent)]" : "text-red-400"}`}>
          {result.correct ? "correct" : "wrong"} · answer {displayAnswer(q)} · <span className="text-zinc-500">enter → next</span>
        </p>
      )}
    </section>
  );
});
