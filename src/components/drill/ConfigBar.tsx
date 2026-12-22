"use client";

import { memo, useState } from "react";
import { SlidersHorizontal } from "lucide-react";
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
  { id: "easy-peasy", label: "easy", tip: "Easy / College Board Medium" },
  { id: "medium-hard", label: "medium", tip: "Medium + Hard" },
  { id: "stressing", label: "hard", tip: "Hard only (stressing)" },
];
const FORMATS: DrillFormat[] = ["all", "mcq", "spr"];
const DOMAINS: (DomainKey | "all")[] = ["all", "algebra", "advanced", "geometry", "psda"];

function Pill({
  active,
  onClick,
  children,
  disabled,
  title,
}: {
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
  disabled?: boolean;
  title?: string;
}) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      aria-pressed={active}
      onClick={(e) => {
        onClick();
        e.currentTarget.blur();
      }}
      className={`whitespace-nowrap rounded-md px-2 py-1 font-mono text-xs transition-colors focus:outline-none ${
        active ? "font-semibold text-[var(--accent)]" : "opacity-55 hover:opacity-100"
      } ${disabled ? "cursor-not-allowed opacity-25 hover:opacity-25" : ""}`}
    >
      {children}
    </button>
  );
}

const Div = () => <span aria-hidden className="mx-1 hidden h-3.5 w-px shrink-0 bg-current opacity-15 sm:block" />;

export const ConfigBar = memo(function ConfigBar({ cfg, poolCount, subCounts, onChange }: Props) {
  const [custom, setCustom] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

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

  const scopeLabel = [
    cfg.domain === "all" ? "all domains" : DOMAIN_LABEL[cfg.domain].toLowerCase(),
    cfg.subtopic !== "all" ? cfg.subtopic.toLowerCase() : null,
    cfg.format !== "all" ? cfg.format : null,
    cfg.diagrams ? "diagrams" : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div data-config className="flex w-full flex-col items-center gap-2.5">
      {/* Monkeytype-style single floating pill bar */}
      <div
        className="flex flex-wrap items-center justify-center gap-x-0.5 gap-y-1 rounded-xl px-3 py-1.5"
        style={{ backgroundColor: "var(--surface, #141418)" }}
      >
        {MODES.map((m) => (
          <Pill
            key={m}
            active={cfg.mode === m}
            onClick={() =>
              onChange({
                mode: m,
                limit: m === "time" ? 300 : m === "retry" ? 10 : cfg.mode === "time" ? 10 : cfg.limit,
              })
            }
          >
            {m}
          </Pill>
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
                {presets.includes(cfg.limit) ? "…" : isTime ? `${+(cfg.limit / 60).toFixed(1)}m` : cfg.limit}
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
                className="w-12 rounded bg-black/30 px-1.5 py-0.5 font-mono text-xs outline-none ring-1 ring-white/20"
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
      </div>

      {/* Quiet Monkeytype-style "english 10k" scope button */}
      <button
        type="button"
        onClick={(e) => {
          setOpen((v) => !v);
          e.currentTarget.blur();
        }}
        className="flex items-center gap-2 rounded-lg px-2.5 py-1 font-mono text-xs opacity-60 transition-opacity hover:opacity-100"
      >
        <SlidersHorizontal className="h-3 w-3" />
        <span>{scopeLabel}</span>
        <span className="opacity-60">· {poolCount} {retry ? "missed" : "q"}</span>
      </button>

      {/* Expandable filters drawer */}
      {open && (
        <div
          className="w-full space-y-2 rounded-xl border border-white/10 p-3"
          style={{ backgroundColor: "var(--surface, #141418)" }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className={`flex flex-wrap items-center gap-0.5 ${retry ? "opacity-40" : ""}`}>
              {DOMAINS.map((d) => (
                <Pill key={d} active={cfg.domain === d} onClick={() => onChange({ domain: d, subtopic: "all" })}>
                  {d === "all" ? "all" : DOMAIN_LABEL[d].toLowerCase()}
                </Pill>
              ))}
            </div>
            <div className={`flex flex-wrap items-center gap-0.5 ${retry ? "opacity-40" : ""}`}>
              {FORMATS.map((f) => (
                <Pill key={f} active={cfg.format === f} onClick={() => onChange({ format: f })}>
                  {f}
                </Pill>
              ))}
              <Pill active={cfg.diagrams} onClick={() => onChange({ diagrams: !cfg.diagrams })} title="Figure-dependent only">
                diagrams
              </Pill>
            </div>
          </div>

          {cfg.domain !== "all" && !retry && (
            <div className="flex flex-wrap items-center gap-0.5 border-t border-white/10 pt-2">
              <Pill active={cfg.subtopic === "all"} onClick={() => onChange({ subtopic: "all" })}>
                all subtopics
              </Pill>
              {SUBTOPICS[cfg.domain].map((s) => {
                const n = subCounts[s] ?? 0;
                return (
                  <Pill key={s} disabled={n === 0} active={cfg.subtopic === s} onClick={() => onChange({ subtopic: s })}>
                    {s.toLowerCase()} <span className="opacity-45">{n}</span>
                  </Pill>
                );
              })}
            </div>
          )}

          {(filtersActive || poolCount === 0) && (
            <div className="flex justify-end border-t border-white/10 pt-2">
              <button
                type="button"
                onClick={() => onChange({ domain: "all", subtopic: "all", format: "all", diagrams: false })}
                className="font-mono text-[11px] opacity-60 hover:text-[var(--accent)] hover:opacity-100"
              >
                reset to all
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
});
