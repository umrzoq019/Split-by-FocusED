"use client";

import { useState } from "react";
import type { DomainKey } from "@/types/drill";
import { SUBTOPICS } from "@/lib/normalizeSubtopic";
import { getLocalSessions } from "@/lib/drill/history";

/** Three lowest subtopic accuracies over the saved sessions (min 3 attempts, below 80%). */
export function WeakSpots({ onPick }: { onPick: (domain: DomainKey, subtopic: string) => void }) {
  // Mounted client-side only (after the bank loads), so localStorage is safe here.
  const [weak] = useState(() => {
    const sum = new Map<string, { c: number; n: number }>();
    for (const s of getLocalSessions())
      for (const b of s.subtopic_stats ?? []) {
        const e = sum.get(b.name) ?? { c: 0, n: 0 };
        sum.set(b.name, { c: e.c + b.correct, n: e.n + b.total });
      }
    return [...sum.entries()]
      .filter(([, v]) => v.n >= 3 && v.c / v.n < 0.8)
      .sort(([, a], [, b]) => a.c / a.n - b.c / b.n)
      .slice(0, 3);
  });
  if (!weak.length) return null;
  return (
    <div className="mb-5 flex flex-wrap items-center gap-2 font-mono text-xs opacity-80">
      <span>weak spots</span>
      {weak.map(([name, v]) => {
        const domain = (Object.keys(SUBTOPICS) as DomainKey[]).find((d) => SUBTOPICS[d].includes(name));
        if (!domain) return null;
        return (
          <button
            key={name}
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onPick(domain, name);
            }}
            className="rounded-md border border-current/20 px-2 py-1 hover:border-current/50"
          >
            {name.toLowerCase()} <span className="text-amber-500">{Math.round((v.c / v.n) * 100)}%</span> ({v.n})
          </button>
        );
      })}
    </div>
  );
}
