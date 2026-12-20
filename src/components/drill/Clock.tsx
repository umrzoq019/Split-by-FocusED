"use client";

import { memo, useEffect, useRef, useState } from "react";
import { fmtClock, type Stopwatch } from "@/lib/drill/stopwatch";

interface Props {
  sw: Stopwatch;
  /** `down` = countdown from limitMs; `up` = elapsed. */
  dir: "down" | "up";
  limitMs: number;
  sessionKey: number;
  onExpire: () => void;
}

/** Isolated ticker: only this component re-renders (once per displayed second). */
export const Clock = memo(function Clock({ sw, dir, limitMs, sessionKey, onExpire }: Props) {
  const [sec, setSec] = useState(0);
  const expireRef = useRef(onExpire);
  useEffect(() => {
    expireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    setSec(0);
    const id = window.setInterval(() => {
      const n = sw.now();
      setSec(Math.floor(n / 1000));
      if (dir === "down" && n >= limitMs) expireRef.current();
    }, 150);
    return () => window.clearInterval(id);
  }, [sw, dir, limitMs, sessionKey]);

  const shown = dir === "down" ? Math.max(0, limitMs - sec * 1000) : sec * 1000;
  const low = dir === "down" && limitMs - sec * 1000 <= 10_000 && sec > 0;
  return (
    <span className={`font-mono text-3xl font-semibold tabular-nums ${low ? "text-red-400" : "text-[var(--accent)]"}`}>
      {fmtClock(dir === "down" ? Math.ceil(shown / 1000) * 1000 : shown)}
    </span>
  );
});
