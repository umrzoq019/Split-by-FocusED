"use client";

import { useState } from "react";
import type { AnswerRecord, DrillQuestion } from "@/types/drill";
import { displayAnswer } from "@/lib/drill/answer";
import { fmtClock } from "@/lib/drill/stopwatch";
import { formatMath } from "@/lib/formatMath";

export interface Summary {
  answered: number;
  correct: number;
  accuracy: number;
  elapsedMs: number;
  pace: number;
  avgMs: number;
  bestStreak: number;
  bySub: { name: string; correct: number; total: number }[];
  newPb: boolean;
  pbLabel: string;
  records: AnswerRecord[];
}

/** Pure; NaN-safe for 0 answers / sub-second runs. */
export function summarize(records: AnswerRecord[], elapsedMs: number): Omit<Summary, "newPb" | "pbLabel"> {
  const answered = records.length;
  const correct = records.filter((r) => r.correct).length;
  let best = 0,
    cur = 0;
  const by = new Map<string, { correct: number; total: number }>();
  for (const r of records) {
    cur = r.correct ? cur + 1 : 0;
    best = Math.max(best, cur);
    const e = by.get(r.subtopic) ?? { correct: 0, total: 0 };
    e.total++;
    if (r.correct) e.correct++;
    by.set(r.subtopic, e);
  }
  const el = Math.max(0, elapsedMs);
  return {
    answered,
    correct,
    accuracy: answered ? Math.round((correct / answered) * 100) : 0,
    elapsedMs: el,
    pace: answered && el >= 1000 ? +(answered / (el / 60000)).toFixed(1) : 0,
    avgMs: answered ? records.reduce((a, r) => a + r.ms, 0) / answered : 0,
    bestStreak: best,
    bySub: [...by.entries()].map(([name, v]) => ({ name, ...v })).sort((a, b) => a.correct / a.total - b.correct / b.total),
    records,
  };
}

function Stat({ label, value, sub, compact }: { label: string; value: string; sub?: string; compact?: boolean }) {
  return (
    <div>
      <div className="font-mono text-[11px] uppercase tracking-widest text-zinc-500">{label}</div>
      <div className={`font-mono font-semibold tabular-nums text-[var(--accent)] ${compact ? "text-2xl sm:text-3xl whitespace-nowrap" : "text-3xl sm:text-4xl"}`}>{value}</div>
      {sub && <div className="font-mono text-xs text-zinc-500">{sub}</div>}
    </div>
  );
}

interface Props {
  s: Summary;
  byId: Map<string, DrillQuestion>;
  flags: Set<string>;
  onRetryMissed: () => void;
  onRestart: () => void;
}

export function ResultsView({ s, byId, flags, onRetryMissed, onRestart }: Props) {
  const [review, setReview] = useState(false);
  const missed = s.records.filter((r) => !r.correct).length;
  const reviewItems = s.records.filter((r) => !r.correct || flags.has(r.id));

  return (
    <section className="animate-question-enter space-y-6">
      <div className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
        <Stat label="score" value={`${s.correct}`} sub={`${s.accuracy}% acc`} />
        <Stat label="solved" value={`${s.answered}`} sub={fmtClock(s.elapsedMs)} />
        <Stat label="pace" value={s.pace.toFixed(1)} sub="q/min" />
        <Stat label="avg / q" value={`${(s.avgMs / 1000).toFixed(1)}s`} />
        <Stat label="best streak" value={`${s.bestStreak}`} />
        {s.pbLabel && <Stat label={s.newPb ? "new pb" : "pb"} value={s.pbLabel} compact />}
      </div>

      {s.bySub.length > 0 && (
        <div className="space-y-1.5">
          <div className="font-mono text-[11px] uppercase tracking-widest text-zinc-500">accuracy by subtopic · weakest first</div>
          {s.bySub.map((b) => {
            const pct = Math.round((b.correct / b.total) * 100);
            return (
              <div key={b.name} className="flex items-center gap-2 font-mono text-xs">
                <span className="w-28 shrink-0 truncate text-zinc-400 sm:w-48">{b.name.toLowerCase()}</span>
                <div className="h-2 flex-1 overflow-hidden rounded bg-white/[0.06]">
                  <div className="h-full rounded" style={{ width: `${pct}%`, background: pct >= 70 ? "var(--accent)" : pct >= 40 ? "#f59e0b" : "#ef4444" }} />
                </div>
                <span className="w-14 text-right tabular-nums text-zinc-400 sm:w-16">
                  {b.correct}/{b.total}
                </span>
              </div>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap gap-2 font-mono text-sm">
        <button type="button" onClick={onRestart} className="rounded-lg bg-[var(--accent)] px-3.5 py-2 font-semibold text-black hover:brightness-110">
          same config
        </button>
        <button
          type="button"
          disabled={missed === 0}
          onClick={onRetryMissed}
          className="rounded-lg border border-white/15 px-3.5 py-2 text-zinc-200 hover:bg-white/[0.06] disabled:opacity-30"
        >
          retry missed {missed > 0 && `(${missed})`}
        </button>
        <button type="button" onClick={() => setReview((v) => !v)} className="rounded-lg border border-white/15 px-3.5 py-2 text-zinc-200 hover:bg-white/[0.06]">
          {review ? "hide" : "review"} explanations
        </button>
      </div>

      {review && (
        <div className="space-y-4">
          {reviewItems.length === 0 && <p className="font-mono text-sm text-zinc-500">nothing missed or flagged</p>}
          {reviewItems.map((r) => {
            const q = byId.get(r.id);
            if (!q) return null;
            return (
              <article key={r.id} className="space-y-2 rounded-xl border border-white/10 bg-white/[0.02] p-4 text-sm">
                <div className="font-mono text-[11px] text-zinc-500">
                  {q.subtopic.toLowerCase()} · {r.correct ? "correct" : "missed"}
                  {flags.has(r.id) && " · flagged"}
                </div>
                <p className="whitespace-pre-wrap text-zinc-200">{formatMath(q.stem)}</p>
                <p className="font-mono text-xs">
                  <span className="text-red-400">{r.given ? `you: ${r.given}` : "you: skipped"}</span> · <span className="text-[var(--accent)]">ans: {formatMath(displayAnswer(q))}</span>
                </p>
                {q.explanation && <p className="whitespace-pre-wrap text-zinc-300">{formatMath(q.explanation)}</p>}
                {q.desmos_tip && <p className="whitespace-pre-wrap text-sky-300/90"><b className="font-mono text-xs">desmos </b>{q.desmos_tip}</p>}
                {q.watch_out && <p className="whitespace-pre-wrap text-amber-300/90"><b className="font-mono text-xs">watch out </b>{q.watch_out}</p>}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
