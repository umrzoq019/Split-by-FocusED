"use client";

import { memo, useState } from "react";
import type { DomainKey, DrillConfig, DrillDifficulty, DrillFormat, DrillMode } from "@/types/drill";
import { DOMAIN_LABEL, SUBTOPICS } from "@/lib/normalizeSubtopic";
import { Q_PRESETS, TIME_PRESETS } from "@/lib/drill/config";

interface Props {
  cfg: DrillConfig;
  poolCount: number;
  subCounts: Record<string, number>;
  onChange: (p: Partial<DrillConfig>) => void;
}

const MODES: DrillMode[] = ["time", "questions", "zen", "retry"];
const DIFFS: { id: DrillDifficulty; label: string; tip: string }[] = [
  { id: "easy-peasy", label: "easy peasy", tip: "Official College Board Medium (+Easy when added), MCQ & short stems first" },
  { id: "medium-hard", label: "medium hard", tip: "Medium + official College Board Hard" },
  { id: "stressing", label: "stressing", tip: "Hard only (TopTierPrep + College Board)" },
];
const FORMATS: DrillFormat[] = ["all", "mcq", "spr"];
const DOMAINS: (DomainKey | "all")[] = ["all", "algebra", "advanced", "geometry", "psda"];

function Pill({
  active,
  onClick,
  children,
  disabled,
  title,
  small,
}: {
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
  disabled?: boolean;
  title?: string;
  small?: boolean;
}) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      aria-pressed={active}
      onClick={(e) => {
        onClick();
        e.currentTarget.blur(); // keep question shortcuts live
      }}
      className={`whitespace-nowrap rounded-md px-2 py-1 font-mono transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30 ${
        small ? "text-[11px]" : "text-xs"
      } ${
        active ? "text-[var(--accent)]" : "text-zinc-400 hover:text-zinc-100"
      } ${disabled ? "cursor-not-allowed opacity-30 hover:text-zinc-400" : ""}`}
    >
      {children}
    </button>
  );
}

const Div = () => <span aria-hidden className="mx-1 hidden h-4 w-px shrink-0 bg-white/10 sm:block" />;

export const ConfigBar = memo(function ConfigBar({ cfg, poolCount, subCounts, onChange }: Props) {
  const [custom, setCustom] = useState<string | null>(null);
  const isTime = cfg.mode === "time";
  const presets = isTime ? TIME_PRESETS : Q_PRESETS;
  const showLimit = cfg.mode !== "zen";
  const retry = cfg.mode === "retry";
  const filtersActive = cfg.domain !== "all" || cfg.subtopic !== "all" || cfg.format !== "all" || cfg.diagrams;
  const applyCustom = () => {
    const v = Number(custom);
    if (Number.isFinite(v) && v > 0) onChange({ limit: isTime ? Math.round(v * 60) : Math.round(v) });
    setCustom(null);
  };

  return (
    <div data-config className="w-full space-y-1.5 rounded-2xl border border-white/10 bg-white/[0.03] px-2 py-1.5">
      <div className="flex flex-wrap items-center gap-x-0.5 gap-y-1">
        {MODES.map((m, i) => (
          <span key={m} className="contents">
            {i === 2 && <Div />}
            <Pill active={cfg.mode === m} onClick={() => onChange({ mode: m, limit: m === "time" ? 300 : m === "retry" ? 10 : cfg.mode === "time" ? 10 : cfg.limit })} small={i >= 2}>
              {m}
            </Pill>
          </span>
        ))}
        {showLimit && (
          <>
            <Div />
            {presets.map((p) => (
              <Pill key={p} active={cfg.limit === p} onClick={() => onChange({ limit: p })}>
                {isTime ? `${p / 60}m` : p}
              </Pill>
            ))}
            {custom === null ? (
              <Pill active={!presets.includes(cfg.limit)} onClick={() => setCustom("")}>
                {presets.includes(cfg.limit) ? "custom" : isTime ? `${+(cfg.limit / 60).toFixed(1)}m` : cfg.limit}
              </Pill>
            ) : (
              <input
                autoFocus
                type="number"
                min={1}
                value={custom}
                placeholder={isTime ? "min" : "qty"}
                onChange={(e) => setCustom(e.target.value)}
                onKeyDown={(e) => {
                  e.stopPropagation();
                  if (e.key === "Enter") applyCustom();
                  if (e.key === "Escape") setCustom(null);
                }}
                onBlur={applyCustom}
                className="w-14 rounded bg-black/40 px-1.5 py-0.5 font-mono text-xs text-zinc-100 outline-none ring-1 ring-white/20"
              />
            )}
          </>
        )}
        <Div />
        <span className={`flex flex-wrap items-center gap-0.5 ${retry ? "opacity-40" : ""}`}>
          {DIFFS.map((d) => (
            <Pill key={d.id} active={cfg.difficulty === d.id} onClick={() => onChange({ difficulty: d.id })} title={d.tip}>
              {d.label}
            </Pill>
          ))}
        </span>
        <span className="ml-1 shrink-0 rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-zinc-300" aria-live="polite">
          {poolCount} {retry ? "missed" : "available"}
        </span>
        <Div />
        <span className={`flex flex-wrap items-center gap-0.5 ${retry ? "opacity-40" : ""}`}>
          {FORMATS.map((f) => (
            <Pill key={f} active={cfg.format === f} onClick={() => onChange({ format: f })}>
              {f}
            </Pill>
          ))}
          <Pill active={cfg.diagrams} onClick={() => onChange({ diagrams: !cfg.diagrams })} title="Figure-dependent questions only" small>
            diagrams
          </Pill>
        </span>
      </div>

      <div className={`flex flex-wrap items-center gap-0.5 border-t border-white/[0.06] pt-1.5 ${retry ? "opacity-40" : ""}`}>
        {DOMAINS.map((d) => (
          <Pill key={d} active={cfg.domain === d} onClick={() => onChange({ domain: d, subtopic: "all" })}>
            {d === "all" ? "all" : DOMAIN_LABEL[d].toLowerCase()}
          </Pill>
        ))}
        {(filtersActive || poolCount === 0) && (
          <button
            type="button"
            onClick={(e) => {
              onChange({ domain: "all", subtopic: "all", format: "all", diagrams: false });
              e.currentTarget.blur();
            }}
            className="ml-auto rounded-md px-2 py-1 font-mono text-[11px] text-zinc-500 hover:text-zinc-100"
          >
            reset to all
          </button>
        )}
      </div>

      {cfg.domain !== "all" && !retry && (
        <div className="flex flex-wrap items-center gap-0.5 border-t border-white/[0.06] pt-1.5">
          <Pill small active={cfg.subtopic === "all"} onClick={() => onChange({ subtopic: "all" })}>
            all subtopics
          </Pill>
          {SUBTOPICS[cfg.domain].map((s) => {
            const n = subCounts[s] ?? 0;
            return (
              <Pill key={s} small disabled={n === 0} active={cfg.subtopic === s} onClick={() => onChange({ subtopic: s })}>
                {s.toLowerCase()} <span className="text-zinc-600">{n}</span>
              </Pill>
            );
          })}
        </div>
      )}
    </div>
  );
});
