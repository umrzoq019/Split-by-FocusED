"use client";

import { useState } from "react";
import { getSupabase } from "@/lib/supabase/client";

/** Lets magic-link and Google users add or change a password. */
export function SetPassword() {
  const [value, setValue] = useState("");
  const [msg, setMsg] = useState("");
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const sb = getSupabase();
    if (!sb) return;
    setMsg("saving…");
    const { error } = await sb.auth.updateUser({ password: value });
    setMsg(error ? error.message : "password saved");
    if (!error) setValue("");
  };
  return (
    <details className="font-mono text-xs text-zinc-400">
      <summary className="cursor-pointer">set or change password</summary>
      <form onSubmit={save} className="mt-2 flex flex-wrap items-center gap-2">
        <input
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          aria-label="New password"
          placeholder="8+ characters"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-zinc-100 outline-none focus:border-white/30"
        />
        <button type="submit" className="rounded-lg border border-white/15 px-3 py-2">save</button>
        <span>{msg}</span>
      </form>
      <p className="mt-1 opacity-60">This is your FocusED password too.</p>
    </details>
  );
}
