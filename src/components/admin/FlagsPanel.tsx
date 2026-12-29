"use client";

import { useEffect, useState } from "react";
import { MathText } from "@/components/drill/MathText";
import { getSupabase } from "@/lib/supabase/client";

interface Flag {
  id: number;
  question_id: string;
  created_at: string;
}

export function FlagsPanel({ stems, onEdit }: { stems: Map<string, string>; onEdit: (questionId: string) => void }) {
  const [flags, setFlags] = useState<Flag[] | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    getSupabase()
      ?.from("split_question_flags")
      .select("id,question_id,created_at")
      .eq("status", "open")
      .order("created_at", { ascending: false })
      .limit(100)
      .then(({ data, error }) => {
        if (error) setErr(error.message);
        setFlags((data as Flag[]) ?? []);
      });
  }, []);
  const resolve = async (id: number) => {
    const { error } = (await getSupabase()?.from("split_question_flags").update({ status: "resolved" }).eq("id", id)) ?? {};
    if (error) return setErr(error.message);
    setFlags((f) => f?.filter((x) => x.id !== id) ?? null);
  };
  if (!flags) return <p className="mt-6 text-sm opacity-60">loading…</p>;
  return (
    <section className="mt-6 space-y-3 text-sm">
      {err && <p className="text-red-400">{err}</p>}
      {!flags.length && !err && <p className="opacity-60">no open reports</p>}
      {flags.map((f) => (
        <div key={f.id} className="space-y-2 rounded-lg border border-white/10 p-3">
          <div className="font-mono text-xs opacity-60">{f.question_id} · {new Date(f.created_at).toLocaleDateString()}</div>
          <p><MathText text={stems.get(f.question_id) ?? "(question not found)"} /></p>
          <div className="flex gap-2 text-xs">
            {stems.has(f.question_id) && (
              <button type="button" onClick={() => onEdit(f.question_id)} className="rounded border border-white/15 px-2 py-1">edit</button>
            )}
            <button type="button" onClick={() => void resolve(f.id)} className="rounded border border-white/15 px-2 py-1">resolve</button>
          </div>
        </div>
      ))}
    </section>
  );
}
