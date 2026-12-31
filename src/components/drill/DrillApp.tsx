"use client";

import { loadBank } from "@/lib/drill/loadRemoteBank";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Flag, Pause } from "lucide-react";
import type { AnswerRecord, DomainKey, DrillConfig, DrillQuestion } from "@/types/drill";
import { SUBTOPICS } from "@/lib/normalizeSubtopic";
import { playCorrect, playFinish, playWrong } from "@/lib/audio";
import { loadSound, onSoundChange, saveSound } from "@/lib/drill/sound";
import { buildQueue, filterBase, prepareBank, subtopicCounts } from "@/lib/drill/pool";
import { parseChallenge, type Challenge } from "@/lib/drill/challenge";
import { ChallengeButton } from "./ChallengeButton";
import { diversify } from "@/lib/drill/diversify";
import { checkAnswer } from "@/lib/drill/answer";
import { DEFAULT_CONFIG, fmtLimit, loadConfig, pbKey, sanitize, saveConfig } from "@/lib/drill/config";
import { Stopwatch } from "@/lib/drill/stopwatch";
import { getFlags, getMissed, getPbs, savePb, toggleFlag, updateMissed } from "@/lib/drill/store";
import { WeakSpots } from "./WeakSpots";
import { getLocalSessions, recordSession } from "@/lib/drill/history";
import { orderWithCooldown, pushRecentId } from "@/lib/drill/cooldown";
import { DEFAULT_SHORTCUTS, labelForKey, loadShortcuts, onShortcutsChange, type SplitShortcuts } from "@/lib/drill/shortcuts";
import { SiteHeader } from "@/components/SiteHeader";
import { Clock } from "./Clock";
import { ConfigBar } from "./ConfigBar";
import { QuestionCard } from "./QuestionCard";
import { ResultsView, summarize, type SaveInfo, type Summary } from "./ResultsView";

type Phase = "ready" | "running" | "paused" | "done";

export function DrillApp() {
  const [sw] = useState(() => new Stopwatch());
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const challengeRef = useRef<Challenge | null>(null);
  const bankRef = useRef<DrillQuestion[]>([]);
  const [bank, setBank] = useState<DrillQuestion[] | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [cfg, setCfg] = useState<DrillConfig>(DEFAULT_CONFIG);
  const [hydrated, setHydrated] = useState(false);
  const [missed, setMissed] = useState<Set<string>>(new Set());
  const [flags, setFlags] = useState<Set<string>>(new Set());
  const [sc, setSc] = useState<SplitShortcuts>(DEFAULT_SHORTCUTS);
  const [sound, setSound] = useState(false);
  const [reward, setReward] = useState<SaveInfo | null>(null);

  const [phase, setPhase] = useState<Phase>("ready");
  const [queue, setQueue] = useState<DrillQuestion[]>([]);
  const [idx, setIdx] = useState(0);
  const [records, setRecords] = useState<AnswerRecord[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [submitted, setSubmitted] = useState<{ correct: boolean } | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [sessionKey, setSessionKey] = useState(0);

  const qStart = useRef(0);
  const doneRef = useRef(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const restartRef = useRef<HTMLButtonElement | null>(null);
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  const finishRef = useRef<() => void>(() => {});
  const poolRef = useRef<DrillQuestion[]>([]);
  const runIdRef = useRef(0);
  const soundRef = useRef(false);
  soundRef.current = sound;

  // ---- load: config (localStorage + URL) and lazy question bank ----
  useEffect(() => {
    const ch = parseChallenge(window.location.search);
    challengeRef.current = ch;
    setChallenge(ch);
    setCfg(
      ch
        ? sanitize({ ...loadConfig(), mode: "questions", limit: ch.ids.length, difficulty: "all", domain: "all", subtopic: "all", format: "all", diagrams: false })
        : loadConfig()
    );
    setMissed(new Set(getMissed()));
    setFlags(new Set(getFlags()));
    setSc(loadShortcuts());
    setSound(loadSound());
    const unsubSc = onShortcutsChange(setSc);
    const unsubSound = onSoundChange(setSound);
    setHydrated(true);
    let dead = false;
    loadBank()
      .then((f) => !dead && setBank(prepareBank(f)))
      .catch((e: Error) => !dead && setLoadErr(e.message));
    return () => {
      dead = true;
      unsubSc();
      unsubSound();
    };
  }, []);

  useEffect(() => {
    if (hydrated) saveConfig(cfg);
  }, [cfg, hydrated]);

  const byId = useMemo(() => new Map((bank ?? []).map((q) => [q.id, q])), [bank]);
  const pool = useMemo(() => {
    if (!bank) return [];
    return cfg.mode === "retry" ? bank.filter((q) => missed.has(q.id)) : filterBase(bank, cfg);
  }, [bank, cfg, missed]);
  poolRef.current = pool;
  bankRef.current = bank ?? [];
  const subCounts = useMemo(() => (bank && cfg.domain !== "all" ? subtopicCounts(bank, cfg) : {}), [bank, cfg]);

  const updateCfg = useCallback(
    (p: Partial<DrillConfig>) => {
      // changing any setting leaves the challenge
      challengeRef.current = null;
      setChallenge(null);
      setCfg((prev) => {
        let n = sanitize({ ...prev, ...p });
        // never get stuck on an empty subtopic
        if (bank && n.mode !== "retry" && n.subtopic !== "all" && filterBase(bank, n).length === 0) n = { ...n, subtopic: "all" };
        return n;
      });
    },
    [bank]
  );

  // ---- session lifecycle ----
  const startSession = useCallback(() => {
    sw.reset();
    doneRef.current = false;
    qStart.current = 0;
    runIdRef.current += 1;
    setReward(null);
    const ch = challengeRef.current;
    const fixed = ch ? ch.ids.flatMap((id) => bankRef.current.filter((x) => x.id === id)) : [];
    setQueue(fixed.length ? fixed : diversify(orderWithCooldown(buildQueue(poolRef.current, cfgRef.current))));
    setIdx(0);
    setRecords([]);
    setSel(null);
    setText("");
    setSubmitted(null);
    setSummary(null);
    setPhase("ready");
    setSessionKey((k) => k + 1);
    restartRef.current?.blur();
  }, [sw]);
  const cfgRef = useRef(cfg);
  cfgRef.current = cfg;

  // any config/bank change resets the session immediately (no reload)
  useEffect(() => {
    if (bank && hydrated) startSession();
  }, [bank, hydrated, cfg, startSession]);

  const q = queue[idx] as DrillQuestion | undefined;
  const isQMode = cfg.mode === "questions" || cfg.mode === "retry";
  const total = isQMode ? Math.min(cfg.limit, queue.length) : Infinity;

  useEffect(() => {
    if (q?.question_type === "spr" && phase !== "paused" && phase !== "done" && !submitted) inputRef.current?.focus();
  }, [q?.id, phase, submitted, q?.question_type]);

  const finish = useCallback(
    (recs: AnswerRecord[]) => {
      if (doneRef.current) return;
      doneRef.current = true;
      sw.pause();
      const c = cfgRef.current;
      const elapsed = c.mode === "time" ? Math.min(sw.now(), c.limit * 1000) : sw.now();
      const base = summarize(recs, elapsed);
      let newPb = false;
      let pbLabel = "";
      if ((c.mode === "time" || c.mode === "questions") && base.answered > 0) {
        const key = pbKey(c);
        newPb = savePb(key, { score: base.correct, accuracy: base.accuracy, pace: base.pace, at: new Date().toISOString() });
        const best = getPbs()[key];
        if (best) pbLabel = `${best.score} · ${best.pace}/m`;
      }
      updateMissed(
        recs.filter((r) => !r.correct).map((r) => r.id),
        recs.filter((r) => r.correct).map((r) => r.id)
      );
      setMissed(new Set(getMissed()));
      setSummary({ ...base, newPb, pbLabel });
      playFinish(soundRef.current, newPb);
      const runId = ++runIdRef.current;
      setReward({ status: "saving" });
      setPhase("done");
      void recordSession({
        mode: c.mode,
        difficulty: c.difficulty,
        domain: c.domain,
        subtopic: c.subtopic,
        format: c.format,
        answered: base.answered,
        correct: base.correct,
        elapsedMs: elapsed,
        bySub: base.bySub,
      })
        .then((res) => {
          if (runIdRef.current !== runId) return;
          if (res.savedRemote) {
            setReward({ status: "saved", xp: res.xpEarned ?? 0, tokens: res.tokensEarned ?? 0 });
          } else {
            setReward(res.signedIn ? { status: "error", reason: res.reason } : { status: "guest" });
          }
        })
        .catch(() => {
          if (runIdRef.current === runId) setReward({ status: "error" });
        });
    },
    [sw]
  );

  const recordsRef = useRef<AnswerRecord[]>([]);
  recordsRef.current = records;
  useEffect(() => {
    finishRef.current = () => finish(recordsRef.current);
  }, [finish]);
  const expire = useCallback(() => finishRef.current(), []);

  const interact = () => {
    if (phase === "ready") {
      sw.start();
      qStart.current = sw.now();
      setPhase("running");
    }
  };

  const commit = (given: string, correct: boolean): AnswerRecord[] => {
    pushRecentId(q!.id);
    const rec: AnswerRecord = { id: q!.id, subtopic: q!.subtopic, correct, ms: Math.max(0, sw.now() - qStart.current), given };
    const next = [...records, rec];
    setRecords(next);
    sw.pause(); // feedback/review time isn't counted
    return next;
  };

  const advance = (count: number, recs: AnswerRecord[]) => {
    if (isQMode && count >= total) return finish(recs);
    let nq = queue;
    if (idx + 1 >= queue.length) {
      if (!poolRef.current.length) return finish(recs);
      let more = diversify(buildQueue(poolRef.current, cfg));
      if (more.length > 1 && more[0].id === queue[queue.length - 1]?.id) more = [...more.slice(1), more[0]];
      nq = [...queue, ...more];
      setQueue(nq);
    }
    setIdx(idx + 1);
    setSel(null);
    setText("");
    setSubmitted(null);
    qStart.current = sw.now();
    sw.start();
    setPhase("running");
  };
  const advanceRef = useRef(advance);
  advanceRef.current = advance;

  // auto-next setting (SiteHeader → settings): move on after feedback once enabled
  useEffect(() => {
    if (!submitted || !sc.autoAdvance || phase !== "running") return;
    const t = window.setTimeout(() => {
      advanceRef.current(recordsRef.current.length, recordsRef.current);
    }, 650);
    return () => window.clearTimeout(t);
  }, [submitted, sc.autoAdvance, phase, idx]);

  const submit = () => {
    if (!q || submitted) return;
    const given = q.question_type === "mcq" ? (sel ?? "") : text.trim();
    if (!given) return;
    const correct = checkAnswer(q, given);
    commit(given, correct);
    if (correct) playCorrect(soundRef.current);
    else playWrong(soundRef.current);
    setSubmitted({ correct });
  };

  const onEnter = () => {
    if (phase === "ready" && !sel && !text.trim()) return interact();
    if (!q) return;
    if (submitted) return advance(records.length, records);
    interact();
    submit();
  };

  const skip = () => {
    if (!q || submitted || phase === "paused") return;
    interact();
    const next = commit("", false);
    advance(next.length, next);
  };

  const pause = () => {
    sw.pause();
    setPhase("paused");
  };
  const resume = () => {
    if (!submitted) sw.start();
    setPhase("running");
  };

  const flag = () => {
    if (!q) return;
    toggleFlag(q.id);
    setFlags(new Set(getFlags()));
  };

  const toggleConfigFocus = () => {
    const root = document.querySelector<HTMLElement>("[data-config]");
    if (!root) return;
    if (root.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
    else root.querySelector<HTMLElement>("button:not(:disabled)")?.focus();
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey) return;
    if (e.altKey) {
      if (sc.restart === "alt+r" && e.key.toLowerCase() === "r") {
        e.preventDefault();
        startSession();
      }
      return;
    }
    const t = e.target as HTMLElement;
    const inCfg = !!t.closest?.("[data-config]");
    const k = e.key;
    if (k === "Escape") {
      e.preventDefault();
      if (phase === "paused") resume();
      else if (phase === "running") pause();
      else toggleConfigFocus();
      return;
    }
    if (k === "Tab") {
      if (phase === "paused" || inCfg || t === restartRef.current) return;
      e.preventDefault();
      if (sc.restart === "tab") startSession();
      else restartRef.current?.focus();
      return;
    }
    if (inCfg || t === restartRef.current) return;
    if (k === "Enter" && (t.tagName === "BUTTON" || t.tagName === "A" || t.tagName === "SUMMARY")) return; // native activation
    if (phase === "paused") {
      if (k === "Enter") {
        e.preventDefault();
        resume();
      }
      return;
    }
    if (k === "Enter") {
      e.preventDefault();
      if (phase !== "done") onEnter();
      return;
    }
    const lk = k.toLowerCase();
    const inInput = t.tagName === "INPUT" || t.tagName === "TEXTAREA";
    if (!inInput && lk === "i") {
      const sheet = document.querySelector<HTMLDetailsElement>("[data-formulas]");
      if (sheet) {
        e.preventDefault();
        sheet.open = !sheet.open;
        return;
      }
    }
    if (!inInput && lk === "e") {
      const d = document.querySelector<HTMLDetailsElement>("[data-explain]");
      if (d) {
        e.preventDefault();
        d.open = !d.open;
        return;
      }
    }
    if (!inInput && sc.restart === "r" && lk === "r") {
      e.preventDefault();
      startSession();
      return;
    }
    if (phase === "done" || !q) return;
    if (!inInput && lk === sc.flag) {
      e.preventDefault();
      return flag();
    }
    if (!inInput && (k === sc.skip || lk === sc.skip.toLowerCase())) {
      e.preventDefault();
      return skip();
    }
    if (q.question_type === "mcq" && !submitted) {
      const letters = Object.keys(q.choices);
      let pick: string | undefined;
      if (/^[1-4]$/.test(k)) pick = letters[Number(k) - 1];
      else if (/^[a-d]$/.test(lk)) pick = lk.toUpperCase();
      if (pick && letters.includes(pick)) {
        e.preventDefault();
        interact();
        setSel(pick);
      }
    } else if (q.question_type === "spr" && !submitted && !inInput && /^[0-9./\-−]$/.test(k)) {
      e.preventDefault();
      interact();
      setText((v) => v + k);
      inputRef.current?.focus();
    }
  };
  useEffect(() => {
    keyRef.current = onKey;
  });
  useEffect(() => {
    const h = (e: KeyboardEvent) => keyRef.current(e);
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const onSelect = useCallback(
    (l: string) => {
      interact();
      setSel(l);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [phase]
  );
  const onText = useCallback(
    (v: string) => {
      interact();
      setText(v);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [phase]
  );

  // ---- derived UI ----
  const correct = records.filter((r) => r.correct).length;
  let streak = 0;
  for (let i = records.length - 1; i >= 0 && records[i].correct; i--) streak++;
  const poolEmpty = hydrated && !!bank && pool.length === 0;
  const resetFilters = () => updateCfg({ mode: cfg.mode === "retry" ? "questions" : cfg.mode, domain: "all", subtopic: "all", format: "all", diagrams: false });

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-4 px-4 py-4">
      <SiteHeader />

      {/* focus mode: faded, not removed, so nothing shifts under the cursor */}
      <div className={phase === "running" ? "pointer-events-none invisible" : ""}>
      <ConfigBar cfg={cfg} poolCount={pool.length} subCounts={subCounts} onChange={updateCfg} />
      </div>

      <main className="flex flex-1 flex-col justify-center py-4">
        {loadErr && (
          <div className="space-y-3 font-mono text-sm">
            <p className="text-red-400">failed to load question bank: {loadErr}</p>
            <button type="button" onClick={() => window.location.reload()} className="rounded-lg border border-white/15 px-3.5 py-2">
              try again
            </button>
          </div>
        )}
        {!loadErr && !bank && <p className="font-mono text-sm text-zinc-500">loading bank…</p>}
        {bank && phase === "ready" && records.length === 0 && getLocalSessions().length === 0 && (
          <p className="mb-4 font-mono text-xs opacity-60">timed SAT Math sprints · click or press 1–4, then enter · your weak topics show up after the first run</p>
        )}
        {bank && phase === "ready" && records.length === 0 && (
          <WeakSpots onPick={(domain, subtopic) => updateCfg({ domain, subtopic, mode: cfg.mode === "retry" ? "questions" : cfg.mode })} />
        )}

        {poolEmpty && (
          <div className="space-y-3 font-mono text-sm text-zinc-400">
            <p>{cfg.mode === "retry" ? "no missed questions saved yet." : "0 questions match this config."}</p>
            <button type="button" onClick={resetFilters} className="rounded-lg bg-[var(--accent)] px-3.5 py-2 font-semibold text-[var(--accent-fg)]">
              {cfg.mode === "retry" ? "back to questions mode" : "reset to all"}
            </button>
          </div>
        )}

        {challenge && bank && (
          <p className="mb-3 rounded-lg border border-[var(--accent)] px-3 py-2 text-center font-mono text-sm">
            challenge: same {challenge.ids.length} questions · score to beat {challenge.beat}/{challenge.ids.length}
          </p>
        )}

        {bank && !poolEmpty && phase === "done" && summary && (
          <div className="mb-4 flex justify-center">
            <ChallengeButton ids={summary.records.map((r) => r.id)} score={summary.correct} />
          </div>
        )}

        {bank && !poolEmpty && phase === "done" && summary && (
          <ResultsView
            s={summary}
            byId={byId}
            flags={flags}
            save={reward}
            onRestart={startSession}
            onRetryMissed={() => updateCfg({ mode: "retry", limit: Math.max(1, Math.min(50, missed.size)) })}
            onPracticeSubtopic={(subtopic) => {
              const domain = (Object.keys(SUBTOPICS) as DomainKey[]).find((d) => SUBTOPICS[d].includes(subtopic));
              if (domain) updateCfg({ domain, subtopic, mode: cfg.mode === "retry" ? "questions" : cfg.mode });
            }}
          />
        )}

        {bank && !poolEmpty && phase !== "done" && q && (
          <div className="space-y-5">
            <div className="flex items-end justify-between gap-3">
              <div className="flex items-baseline gap-3">
                <Clock sw={sw} dir={cfg.mode === "time" ? "down" : "up"} limitMs={cfg.mode === "time" ? cfg.limit * 1000 : 0} sessionKey={sessionKey} onExpire={expire} />
                <span className="font-mono text-sm tabular-nums text-zinc-500">
                  {isQMode ? `${records.length}/${total}` : `${correct} correct · ${records.length} done`}
                  {records.length > 0 && <span className="ml-2">{Math.round((correct / records.length) * 100)}%</span>}
                  {records.length > 0 && (
                    <span className="ml-2 opacity-70">
                      {(records.reduce((a, r) => a + r.ms, 0) / records.length / 1000).toFixed(1)}s/q
                    </span>
                  )}
                  {streak > 1 && <span className="ml-2 text-amber-400">×{streak}</span>}
                </span>
              </div>
              <div className="flex items-center gap-1 font-mono text-xs text-zinc-500">
                <span className="hidden sm:inline">
                  {cfg.mode} {cfg.mode === "time" || cfg.mode === "questions" ? fmtLimit(cfg) : ""}
                </span>
                <button type="button" onClick={flag} aria-label="Flag question (F)" className="rounded p-1.5 focus-visible:outline focus-visible:outline-[var(--accent)] hover:text-amber-400">
                  <Flag className={`h-4 w-4 ${flags.has(q.id) ? "fill-amber-400 text-amber-400" : ""}`} />
                </button>
                <button type="button" onClick={phase === "running" ? pause : undefined} aria-label="Pause (Esc)" className="rounded p-1.5 focus-visible:outline focus-visible:outline-[var(--accent)] hover:text-zinc-100">
                  <Pause className="h-4 w-4" />
                </button>
                {(cfg.mode === "zen" || records.length > 0) && (
                  <button type="button" onClick={() => finish(records)} className="rounded px-2 py-1 focus-visible:outline focus-visible:outline-[var(--accent)] hover:text-zinc-100">
                    end
                  </button>
                )}
              </div>
            </div>
            {isQMode && (
              <div className="h-0.5 rounded bg-white/10" role="progressbar" aria-valuenow={records.length} aria-valuemin={0} aria-valuemax={total}>
                <div className="h-full rounded bg-[var(--accent)] transition-[width]" style={{ width: `${(records.length / Math.max(1, total)) * 100}%` }} />
              </div>
            )}
            <QuestionCard
              key={q.id + ":" + idx}
              q={q}
              sel={sel}
              text={text}
              result={submitted}
              flagged={flags.has(q.id)}
              inputRef={inputRef}
              onSelect={onSelect}
              onText={onText}
            />
            {phase === "ready" && <p className="font-mono text-xs text-zinc-600">timer starts on first answer input · enter to begin</p>}
          </div>
        )}
      </main>

      <footer className="flex flex-wrap items-center justify-between gap-2 pb-2 font-mono text-[11px] text-zinc-600">
        <span>1-4/a-d pick · enter submit/next · {sc.flag} flag · {labelForKey(sc.skip)} skip · esc pause</span>
        <span className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => saveSound(!sound)}
            aria-pressed={sound}
            title="Correct / wrong / finish chimes (off by default)"
            className={`rounded-md border px-2 py-1 hover:text-zinc-100 focus:outline-none focus-visible:border-[var(--accent)] ${
              sound ? "border-[var(--accent)]/50 text-[var(--accent)]" : "border-white/10 text-zinc-400"
            }`}
          >
            sound {sound ? "on" : "off"}
          </button>
          <button
            ref={restartRef}
            type="button"
            onClick={startSession}
            className="rounded-md border border-white/10 px-2 py-1 text-zinc-400 hover:text-zinc-100 focus:outline-none focus-visible:border-[var(--accent)] focus-visible:text-[var(--accent)]"
          >
            {sc.restart === "off" ? "click — restart" : `${sc.restart} — restart`}
          </button>
        </span>
      </footer>

      {phase === "paused" && (
        <div role="dialog" aria-modal="true" aria-label="Paused" className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(0,0,0,0.7)] p-4">
          <div className="w-full max-w-xs space-y-2 rounded-2xl border border-white/10 bg-[var(--surface)] p-5 font-mono text-sm">
            <p className="pb-1 text-zinc-400">paused</p>
            <button type="button" autoFocus onClick={resume} className="w-full rounded-lg bg-[var(--accent)] py-2 font-semibold text-[var(--accent-fg)]">
              resume (esc)
            </button>
            <button type="button" onClick={() => finish(records)} className="w-full rounded-lg border border-white/15 py-2 text-zinc-200">
              end &amp; results
            </button>
            <button type="button" onClick={startSession} className="w-full rounded-lg border border-white/15 py-2 text-zinc-200">
              restart
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
