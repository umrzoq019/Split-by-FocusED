import Link from "next/link";
import type { DomainKey } from "@/types/drill";
import { DOMAIN_LABEL, SUBTOPICS } from "@/lib/normalizeSubtopic";
import type { SplitSession } from "@/lib/drill/history";

/** Accuracy by DSAT domain and pace over the recent runs already loaded (no extra queries). */
export function DomainStats({ sessions }: { sessions: SplitSession[] }) {
  const domains = Object.keys(SUBTOPICS) as DomainKey[];
  const rows = domains.map((d) => {
    let c = 0;
    let n = 0;
    for (const s of sessions)
      for (const b of s.subtopic_stats ?? [])
        if (SUBTOPICS[d].includes(b.name)) {
          c += b.correct;
          n += b.total;
        }
    return { d, n, pct: n ? Math.round((c / n) * 100) : null };
  });
  const answered = sessions.reduce((a, s) => a + s.answered, 0);
  if (!answered) return null;
  const sec = sessions.reduce((a, s) => a + s.elapsed_ms, 0) / 1000 / answered;
  // need a few attempts before calling a domain weak
  const weak = rows.filter((r) => r.n >= 3).sort((a, b) => (a.pct ?? 0) - (b.pct ?? 0))[0];
  return (
    <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.02] p-3 font-mono text-xs">
      <div className="flex justify-between text-[11px] uppercase tracking-widest text-zinc-500">
        <span>accuracy by domain · last {sessions.length} runs</span>
        <span>{sec.toFixed(1)}s/q</span>
      </div>
      {rows.map((r) => (
        <div key={r.d} className="flex justify-between text-zinc-300">
          <span>{DOMAIN_LABEL[r.d]}</span>
          <span className="tabular-nums text-zinc-400">{r.pct === null ? "—" : `${r.pct}% of ${r.n}`}</span>
        </div>
      ))}
      {weak && (
        <Link href={`/?mode=questions&limit=10&diff=all&domain=${weak.d}`} className="inline-block rounded-lg bg-[var(--accent)] px-3 py-1.5 font-semibold text-[var(--accent-fg)]">
          drill {DOMAIN_LABEL[weak.d]}
        </Link>
      )}
    </div>
  );
}
