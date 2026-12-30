"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase/client";

interface Metrics {
  users: number;
  active_7d: number;
  returned: number;
  runs_7d: number;
  answered_7d: number;
  improve_sample: number;
  accuracy_change: number | null;
}

export function MetricsPanel() {
  const [m, setM] = useState<Metrics | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    getSupabase()
      ?.rpc("split_admin_metrics")
      .then(({ data, error }) => (error ? setErr(error.message) : setM(data as Metrics)));
  }, []);
  if (err) return <p className="mt-6 text-sm text-red-400">{err}</p>;
  if (!m) return <p className="mt-6 text-sm opacity-60">loading…</p>;
  const change = m.accuracy_change;
  const rows: [string, string][] = [
    ["signed-in students with a run", String(m.users)],
    ["active in last 7 days", String(m.active_7d)],
    ["came back on a second day", `${m.returned} of ${m.users}`],
    ["runs, last 7 days", String(m.runs_7d)],
    ["questions answered, last 7 days", String(m.answered_7d)],
    [`accuracy change, later vs earlier runs (${m.improve_sample} with 4+ runs)`, change === null ? "not enough data" : `${change > 0 ? "+" : ""}${change} points`],
  ];
  return (
    <section className="mt-6 space-y-2 text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-4 border-b border-white/10 py-2">
          <span className="opacity-70">{k}</span>
          <span className="font-mono tabular-nums">{v}</span>
        </div>
      ))}
      <p className="text-xs opacity-50">Excludes admins and guests. Accuracy change ignores difficulty, so treat small samples as anecdotes.</p>
    </section>
  );
}
