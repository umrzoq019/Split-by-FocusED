"use client";

import { useState } from "react";
import { RotateCcw, RefreshCw, AlertTriangle, FileText, Share2, Check, ExternalLink } from "lucide-react";
import type { AnswerRecord, DrillQuestion } from "@/types/drill";
import { displayAnswer } from "@/lib/drill/answer";
import { fmtClock } from "@/lib/drill/stopwatch";
import { MathText } from "@/components/drill/MathText";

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

function RunChart({ records }: { records: AnswerRecord[] }) {
  if (records.length < 2) {
    return (
      <div className="flex h-40 items-center justify-center rounded-xl font-mono text-xs opacity-40" style={{ backgroundColor: "var(--surface, #141418)" }}>
        solve 2+ questions to plot your split curve
      </div>
    );
  }
  const w = 520;
  const h = 156;
  const padX = 28;
  const padY = 20;
  const secs = records.map((r) => Math.max(0.5, r.ms / 1000));
  const maxS = Math.max(...secs, 5);
  const avgS = secs.reduce((a, b) => a + b, 0) / secs.length;

  const x = (i: number) => padX + (i / (records.length - 1)) * (w - padX * 2);
  const y = (s: number) => h - padY - (s / maxS) * (h - padY * 2);

  const linePts = secs.map((s, i) => `${x(i).toFixed(1)},${y(s).toFixed(1)}`).join(" ");
  const avgY = y(avgS);

  return (
    <div className="w-full rounded-xl p-3" style={{ backgroundColor: "var(--surface, #141418)" }}>
      <div className="mb-1 flex items-center justify-between font-mono text-[10px] uppercase tracking-widest opacity-45">
        <span>sec / question</span>
        <span>avg {avgS.toFixed(1)}s</span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="h-36 w-full overflow-visible">
        <line x1={padX} y1={avgY} x2={w - padX} y2={avgY} stroke="currentColor" strokeOpacity="0.18" strokeDasharray="4 4" />
        <polyline fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" points={linePts} />
        {records.map((r, i) => (
          <g key={r.id + i}>
            <circle cx={x(i)} cy={y(secs[i])} r="4" fill={r.correct ? "var(--accent)" : "#ef4444"} />
            <text x={x(i)} y={h - 4} textAnchor="middle" fill="currentColor" opacity="0.35" fontSize="9" fontFamily="monospace">
              {i + 1}
            </text>
          </g>
        ))}
      </svg>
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
  const [copied, setCopied] = useState(false);
  const missed = s.records.filter((r) => !r.correct).length;
  const reviewItems = s.records.filter((r) => !r.correct || flags.has(r.id));
  const weakest = s.bySub[0];
  const hasWeak = weakest && weakest.correct < weakest.total;

  const copyScore = async () => {
    const text = `SPLIT by FocusED · ${s.pace.toFixed(1)} q/min · ${s.accuracy}% acc (${s.correct}/${s.answered}) in ${fmtClock(s.elapsedMs)}\nbeat me → https://split-focused.vercel.app`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard unavailable in restricted webview
    }
  };

  return (
    <section className="animate-question-enter space-y-6">
      {/* Monkeytype hero: big pace + acc on left, split curve on right */}
      <div className="grid items-center gap-6 md:grid-cols-[150px_1fr]">
        <div className="flex flex-row gap-6 md:flex-col md:gap-3">
          <div>
            <div className="font-mono text-xs opacity-50">q/min</div>
            <div className="font-mono text-5xl font-semibold leading-none tabular-nums text-[var(--accent)]">
              {Math.round(s.pace)}
            </div>
          </div>
          <div>
            <div className="font-mono text-xs opacity-50">acc</div>
            <div className="font-mono text-5xl font-semibold leading-none tabular-nums text-[var(--accent)]">
              {s.accuracy}%
            </div>
          </div>
        </div>
        <RunChart records={s.records} />
      </div>

      {/* Bottom stat strip */}
      <div className="grid grid-cols-2 gap-4 font-mono sm:grid-cols-5">
        <div>
          <div className="text-[11px] opacity-45">score</div>
          <div className="text-xl tabular-nums text-[var(--accent)]">
            {s.correct}/{s.answered}
          </div>
        </div>
        <div>
          <div className="text-[11px] opacity-45">avg / q</div>
          <div className="text-xl tabular-nums">{(s.avgMs / 1000).toFixed(1)}s</div>
        </div>
        <div>
          <div className="text-[11px] opacity-45">best streak</div>
          <div className="text-xl tabular-nums">{s.bestStreak}</div>
        </div>
        <div>
          <div className="text-[11px] opacity-45">time</div>
          <div className="text-xl tabular-nums">{fmtClock(s.elapsedMs)}</div>
        </div>
        <div>
          <div className="text-[11px] opacity-45">{s.newPb ? "new pb" : "pb"}</div>
          <div className="text-xl tabular-nums text-[var(--accent)]">{s.pbLabel || "—"}</div>
        </div>
      </div>

      {/* Subtopic bars + FocusED funnel */}
      {s.bySub.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-widest opacity-45">
            <span>subtopics · weakest first</span>
            {hasWeak && (
              <a
                href="https://focused-edu.vercel.app"
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 normal-case tracking-normal text-[var(--accent)] opacity-90 hover:opacity-100"
              >
                weak on {weakest.name.toLowerCase()}? study on FocusED <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
          {s.bySub.map((b) => {
            const pct = Math.round((b.correct / b.total) * 100);
            return (
              <div key={b.name} className="flex items-center gap-2 font-mono text-xs">
                <span className="w-28 shrink-0 truncate opacity-65 sm:w-48">{b.name.toLowerCase()}</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded bg-white/[0.08]">
                  <div className="h-full rounded" style={{ width: `${pct}%`, background: pct >= 70 ? "var(--accent)" : pct >= 40 ? "#f59e0b" : "#ef4444" }} />
                </div>
                <span className="w-12 text-right tabular-nums opacity-65">
                  {b.correct}/{b.total}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Monkeytype-style icon action bar */}
      <div className="flex flex-wrap items-center justify-center gap-6 pt-2 font-mono text-xs">
        <button type="button" onClick={onRestart} className="flex items-center gap-1.5 opacity-70 transition-opacity hover:text-[var(--accent)] hover:opacity-100">
          <RotateCcw className="h-4 w-4" /> same config
        </button>
        <button type="button" onClick={onRestart} className="flex items-center gap-1.5 opacity-70 transition-opacity hover:text-[var(--accent)] hover:opacity-100">
          <RefreshCw className="h-4 w-4" /> restart
        </button>
        <button
          type="button"
          disabled={missed === 0}
          onClick={onRetryMissed}
          className="flex items-center gap-1.5 opacity-70 transition-opacity hover:text-[var(--accent)] hover:opacity-100 disabled:opacity-25"
        >
          <AlertTriangle className="h-4 w-4" /> retry missed {missed > 0 && `(${missed})`}
        </button>
        <button type="button" onClick={() => setReview((v) => !v)} className="flex items-center gap-1.5 opacity-70 transition-opacity hover:text-[var(--accent)] hover:opacity-100">
          <FileText className="h-4 w-4" /> {review ? "hide" : "review"}
        </button>
        <button type="button" onClick={() => void copyScore()} className="flex items-center gap-1.5 text-[var(--accent)] opacity-85 transition-opacity hover:opacity-100">
          {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />} {copied ? "copied!" : "share score"}
        </button>
      </div>

      {review && (
        <div className="space-y-4">
          {reviewItems.length === 0 && <p className="font-mono text-sm opacity-50">nothing missed or flagged</p>}
          {reviewItems.map((r) => {
            const q = byId.get(r.id);
            if (!q) return null;
            return (
              <article key={r.id} className="space-y-2 rounded-xl border border-white/10 p-4 text-sm" style={{ backgroundColor: "var(--surface, #141418)" }}>
                <div className="font-mono text-[11px] opacity-50">
                  {q.subtopic.toLowerCase()} · {r.correct ? "correct" : "missed"}
                  {flags.has(r.id) && " · flagged"}
                </div>
                <div className="whitespace-pre-wrap"><MathText text={q.stem} /></div>
                <p className="font-mono text-xs">
                  <span className="text-red-400">{r.given ? `you: ${r.given}` : "you: skipped"}</span> ·{" "}
                  <span className="text-[var(--accent)]">ans: <MathText text={displayAnswer(q)} /></span>
                </p>
                {q.explanation && <div className="whitespace-pre-wrap opacity-80"><MathText text={q.explanation} /></div>}
                {q.desmos_tip && <p className="whitespace-pre-wrap text-sky-400/90"><b className="font-mono text-xs">desmos </b>{q.desmos_tip}</p>}
                {q.watch_out && <p className="whitespace-pre-wrap text-amber-400/90"><b className="font-mono text-xs">watch out </b>{q.watch_out}</p>}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
