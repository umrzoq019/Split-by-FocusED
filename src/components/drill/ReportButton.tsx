"use client";

import { useState } from "react";
import { getSupabase } from "@/lib/supabase/client";

/** Sends one row to split_question_flags on click. Signed-in users only (enforced by RLS). */
export function ReportButton({ questionId }: { questionId: string }) {
  const [msg, setMsg] = useState("");
  const report = async () => {
    const sb = getSupabase();
    const session = sb ? (await sb.auth.getSession()).data.session : null;
    if (!sb || !session) return setMsg("sign in to report");
    setMsg("sending…");
    const { error } = await sb.from("split_question_flags").insert({ question_id: questionId });
    // 23505 = already reported by this user
    setMsg(!error || error.code === "23505" ? "reported, thanks" : "could not send");
  };
  return (
    <button
      type="button"
      disabled={!!msg && msg !== "could not send"}
      onClick={(e) => {
        e.currentTarget.blur();
        void report();
      }}
      className="font-mono text-[11px] text-zinc-500 underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-[var(--accent)]"
    >
      {msg || "report bad question"}
    </button>
  );
}
