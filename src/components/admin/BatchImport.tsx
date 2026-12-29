"use client";

import { useState } from "react";
import { MathText } from "@/components/drill/MathText";
import { getSupabase } from "@/lib/supabase/client";
import { validateBatch } from "@/lib/drill/validateBatch";

export function BatchImport({ existing, onDone }: { existing: { id: string; stem: string }[]; onDone: () => void }) {
  const [text, setText] = useState("");
  const [result, setResult] = useState<ReturnType<typeof validateBatch> | null>(null);
  const [msg, setMsg] = useState("");
  const insert = async () => {
    const sb = getSupabase();
    if (!sb || !result || result.errors.length) return;
    setMsg("saving…");
    // insert, not upsert: an existing id can never be overwritten
    const { error } = await sb.from("split_questions").insert(result.rows);
    if (error) return setMsg(error.message);
    setMsg(`added ${result.rows.length}`);
    setText("");
    setResult(null);
    onDone();
  };
  return (
    <section className="mt-6 space-y-3 text-sm">
      <textarea
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setResult(null);
          setMsg("");
        }}
        rows={10}
        placeholder='[{"id":"alg-900","domain":"Algebra","skill":"Linear equations","difficulty":"Easy","question_type":"mcq","stem":"...","choices":{"A":"","B":"","C":"","D":""},"answer":"A"}]'
        className="w-full rounded border border-white/10 bg-black/30 p-3 font-mono text-xs"
      />
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => setResult(validateBatch(text, existing))} className="rounded border border-white/15 px-3 py-1.5">
          check
        </button>
        <button type="button" disabled={!result || result.errors.length > 0} onClick={() => void insert()} className="rounded bg-emerald-500 px-3 py-1.5 font-semibold text-black disabled:opacity-30">
          add {result && !result.errors.length ? result.rows.length : ""}
        </button>
        <span className="text-xs opacity-60">{msg}</span>
      </div>
      {result?.errors.map((e) => (
        <p key={e} className="font-mono text-xs text-red-400">{e}</p>
      ))}
      {result && !result.errors.length && result.rows.slice(0, 5).map((q) => (
        <p key={q.id} className="rounded border border-white/10 p-2">
          <MathText text={q.stem} />
        </p>
      ))}
    </section>
  );
}
