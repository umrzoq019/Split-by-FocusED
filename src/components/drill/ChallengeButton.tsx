"use client";

import { useState } from "react";
import { challengeUrl, MAX_CHALLENGE } from "@/lib/drill/challenge";

export function ChallengeButton({ ids, score }: { ids: string[]; score: number }) {
  const [msg, setMsg] = useState("");
  const unique = [...new Set(ids)];
  if (!unique.length || unique.length > MAX_CHALLENGE) return null;
  const share = async () => {
    const url = challengeUrl(window.location.origin, unique, Math.min(score, unique.length));
    const text = `I got ${score}/${unique.length} on SPLIT. Same questions, can you beat me?`;
    try {
      if (navigator.share) await navigator.share({ text, url });
      else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        setMsg("link copied");
      }
    } catch {
      // share sheet closed or clipboard blocked
    }
  };
  return (
    <button type="button" onClick={() => void share()} className="rounded-lg bg-[var(--accent)] px-4 py-2 font-mono text-sm font-semibold text-[var(--accent-fg)]">
      {msg || "challenge a friend"}
    </button>
  );
}
