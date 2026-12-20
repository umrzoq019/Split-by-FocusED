"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { COMING_SOON_TRACKS, TRACKS, getTrackById } from "@/data/tracks";
import type {
  GameMode,
  Question,
  RunRecord,
  SplitResult,
  SplitStore,
} from "@/types/split";
import { playCorrect, playFinish, playTick, playWrong } from "@/lib/audio";
import { getUtcDateString } from "@/lib/format";
import { selectQuestionsForRun } from "@/lib/seed";
import {
  createDefaultStore,
  getEffectiveStreak,
  getTrackStats,
  loadStore,
  recordRunResult,
  savePreferences,
} from "@/lib/storage";
import { ActiveRunView, type ActiveFeedback } from "./ActiveRunView";
import { Header } from "./Header";
import { LobbyView } from "./LobbyView";
import { ResultView } from "./ResultView";

type Phase = "lobby" | "running" | "results";

const WRONG_UNLOCK_LOCK_MS = 350;
const CORRECT_FLASH_MS = 220;

export function SplitApp() {
  const [store, setStore] = useState<SplitStore>(createDefaultStore);
  const [hydrated, setHydrated] = useState(false);
  const [utcDate, setUtcDate] = useState<string | null>(null);

  const [phase, setPhase] = useState<Phase>("lobby");
  const [runQuestions, setRunQuestions] = useState<Question[]>([]);
  const [runDailyDate, setRunDailyDate] = useState<string | null>(null);
  const [runMode, setRunMode] = useState<GameMode>("sprint");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [splits, setSplits] = useState<SplitResult[]>([]);
  const [feedback, setFeedback] = useState<ActiveFeedback | null>(null);
  const [elapsedRawMs, setElapsedRawMs] = useState(0);
  const [currentSplitMs, setCurrentSplitMs] = useState(0);
  const [lastResult, setLastResult] = useState<RunRecord | null>(null);

  // Refs for rock-solid timing & zero stale closures inside RAF/keydown/timeouts.
  const phaseRef = useRef<Phase>("lobby");
  const feedbackRef = useRef<ActiveFeedback | null>(null);
  const runQuestionsRef = useRef<Question[]>([]);
  const currentIndexRef = useRef(0);
  const splitsRef = useRef<SplitResult[]>([]);
  const runModeRef = useRef<GameMode>("sprint");
  const runDailyDateRef = useRef<string | null>(null);
  const storeRef = useRef<SplitStore>(store);
  const accumulatedRawMsRef = useRef(0);
  const questionStartMsRef = useRef<number>(0);
  const timerRunningRef = useRef(false);
  const rafIdRef = useRef<number | null>(null);
  const advanceTimeoutRef = useRef<number | null>(null);
  const feedbackNonceRef = useRef(0);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);
  useEffect(() => {
    feedbackRef.current = feedback;
  }, [feedback]);
  useEffect(() => {
    runQuestionsRef.current = runQuestions;
  }, [runQuestions]);
  useEffect(() => {
    currentIndexRef.current = currentIndex;
  }, [currentIndex]);
  useEffect(() => {
    splitsRef.current = splits;
  }, [splits]);
  useEffect(() => {
    runModeRef.current = runMode;
  }, [runMode]);
  useEffect(() => {
    runDailyDateRef.current = runDailyDate;
  }, [runDailyDate]);
  useEffect(() => {
    storeRef.current = store;
  }, [store]);

  // Safe client hydration for localStorage and UTC date (prevents SSR mismatches).
  useEffect(() => {
    const loaded = loadStore();
    setStore(loaded);
    storeRef.current = loaded;
    setUtcDate(getUtcDateString());
    setHydrated(true);
  }, []);

  const selectedTrack = useMemo(
    () => getTrackById(store.preferences.selectedTrackId),
    [store.preferences.selectedTrackId]
  );
  const selectedTrackRef = useRef(selectedTrack);
  useEffect(() => {
    selectedTrackRef.current = selectedTrack;
  }, [selectedTrack]);

  // Apply active track accent color to document root for cohesive theming.
  useEffect(() => {
    document.documentElement.style.setProperty("--accent", selectedTrack.accent);
  }, [selectedTrack.accent]);

  const selectedMode = store.preferences.selectedMode;
  const soundEnabled = store.preferences.soundEnabled;

  const trackStats = useMemo(
    () => getTrackStats(store, selectedTrack.id),
    [store, selectedTrack.id]
  );

  const effectiveStreak = useMemo(
    () => (hydrated && utcDate ? getEffectiveStreak(trackStats, utcDate) : 0),
    [hydrated, utcDate, trackStats]
  );

  const todayEntry = useMemo(
    () => (hydrated && utcDate ? trackStats.dailyByDate[utcDate] ?? null : null),
    [hydrated, utcDate, trackStats]
  );

  const headerPbMs =
    selectedMode === "daily" ? trackStats.dailyBestMs : trackStats.sprintBestMs;

  const clearTimers = useCallback(() => {
    if (rafIdRef.current !== null) {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    if (advanceTimeoutRef.current !== null) {
      window.clearTimeout(advanceTimeoutRef.current);
      advanceTimeoutRef.current = null;
    }
    timerRunningRef.current = false;
  }, []);

  const startClockLoop = useCallback(() => {
    if (rafIdRef.current !== null) {
      window.cancelAnimationFrame(rafIdRef.current);
    }
    const tick = () => {
      if (!timerRunningRef.current) return;
      const now = performance.now();
      const splitNow = Math.max(0, now - questionStartMsRef.current);
      setCurrentSplitMs(splitNow);
      setElapsedRawMs(accumulatedRawMsRef.current + splitNow);
      rafIdRef.current = window.requestAnimationFrame(tick);
    };
    rafIdRef.current = window.requestAnimationFrame(tick);
  }, []);

  const finishRun = useCallback(
    (finalSplits: SplitResult[]) => {
      clearTimers();
      const track = selectedTrackRef.current;
      const mode = runModeRef.current;
      const dailyDate = runDailyDateRef.current;

      const rawTimeMs = finalSplits.reduce((sum, s) => sum + s.splitMs, 0);
      const penaltyTimeMs = finalSplits.reduce((sum, s) => sum + s.penaltyMs, 0);
      const penaltyCount = finalSplits.filter((s) => !s.correct).length;
      const correctCount = finalSplits.length - penaltyCount;
      const finalTimeMs = rawTimeMs + penaltyTimeMs;
      const averageSplitMs =
        finalSplits.length > 0 ? rawTimeMs / finalSplits.length : 0;
      const correctSplits = finalSplits.filter((s) => s.correct);
      const fastestCorrectSplitMs =
        correctSplits.length > 0
          ? Math.min(...correctSplits.map((s) => s.splitMs))
          : null;

      const rawRecord: RunRecord = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        trackId: track.id,
        trackTitle: track.title,
        mode,
        dailyDate,
        completedAt: new Date().toISOString(),
        questionCount: finalSplits.length,
        correctCount,
        penaltyCount,
        penaltySecondsPerMiss: track.penaltySeconds,
        rawTimeMs,
        penaltyTimeMs,
        finalTimeMs,
        averageSplitMs,
        fastestCorrectSplitMs,
        splits: finalSplits,
      };

      const { store: nextStore, record } = recordRunResult(
        storeRef.current,
        rawRecord
      );
      storeRef.current = nextStore;
      setStore(nextStore);
      setLastResult(record);
      setPhase("results");
      phaseRef.current = "results";
      playFinish(nextStore.preferences.soundEnabled, Boolean(record.isNewPb));
    },
    [clearTimers]
  );

  const advanceToNextQuestion = useCallback(() => {
    const nextIdx = currentIndexRef.current + 1;
    const allQuestions = runQuestionsRef.current;

    if (nextIdx >= allQuestions.length) {
      finishRun(splitsRef.current);
      return;
    }

    setFeedback(null);
    feedbackRef.current = null;
    setCurrentIndex(nextIdx);
    currentIndexRef.current = nextIdx;
    setCurrentSplitMs(0);

    questionStartMsRef.current = performance.now();
    timerRunningRef.current = true;
    startClockLoop();
  }, [finishRun, startClockLoop]);

  const startRun = useCallback(
    (overrideMode?: GameMode) => {
      clearTimers();
      const track = selectedTrackRef.current;
      const mode = overrideMode ?? storeRef.current.preferences.selectedMode;
      const todayUtc = getUtcDateString();
      setUtcDate(todayUtc);

      const questions = selectQuestionsForRun(track, mode, todayUtc);
      const dailyForRun = mode === "daily" ? todayUtc : null;

      setRunMode(mode);
      runModeRef.current = mode;
      setRunDailyDate(dailyForRun);
      runDailyDateRef.current = dailyForRun;
      setRunQuestions(questions);
      runQuestionsRef.current = questions;
      setCurrentIndex(0);
      currentIndexRef.current = 0;
      setSplits([]);
      splitsRef.current = [];
      setFeedback(null);
      feedbackRef.current = null;
      setLastResult(null);
      accumulatedRawMsRef.current = 0;
      setElapsedRawMs(0);
      setCurrentSplitMs(0);

      setPhase("running");
      phaseRef.current = "running";
      playTick(storeRef.current.preferences.soundEnabled);

      questionStartMsRef.current = performance.now();
      timerRunningRef.current = true;
      startClockLoop();
    },
    [clearTimers, startClockLoop]
  );

  const goLobby = useCallback(() => {
    clearTimers();
    setFeedback(null);
    feedbackRef.current = null;
    setPhase("lobby");
    phaseRef.current = "lobby";
    setUtcDate(getUtcDateString());
  }, [clearTimers]);

  const handleSelectAnswer = useCallback(
    (optionIndex: number) => {
      if (phaseRef.current !== "running") return;
      if (feedbackRef.current !== null) return;

      const question = runQuestionsRef.current[currentIndexRef.current];
      if (!question) return;

      const now = performance.now();
      const splitMs = Math.max(0, Math.round(now - questionStartMsRef.current));
      timerRunningRef.current = false;
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }

      accumulatedRawMsRef.current += splitMs;
      setElapsedRawMs(accumulatedRawMsRef.current);
      setCurrentSplitMs(splitMs);

      const track = selectedTrackRef.current;
      const correct = optionIndex === question.answerIndex;
      const penaltyMs = correct ? 0 : track.penaltySeconds * 1000;

      const splitResult: SplitResult = {
        questionId: question.id,
        prompt: question.prompt,
        options: question.options,
        topic: question.topic,
        difficulty: question.difficulty,
        explanation: question.explanation,
        selectedIndex: optionIndex,
        answerIndex: question.answerIndex,
        correct,
        splitMs,
        penaltyMs,
      };

      const updatedSplits = [...splitsRef.current, splitResult];
      splitsRef.current = updatedSplits;
      setSplits(updatedSplits);

      feedbackNonceRef.current += 1;
      const nextFeedback: ActiveFeedback = {
        selectedIndex: optionIndex,
        correct,
        penaltySeconds: track.penaltySeconds,
        splitMs,
        unlockAtMs: correct ? now : now + WRONG_UNLOCK_LOCK_MS,
        nonce: feedbackNonceRef.current,
      };
      feedbackRef.current = nextFeedback;
      setFeedback(nextFeedback);

      if (correct) {
        playCorrect(storeRef.current.preferences.soundEnabled);
        advanceTimeoutRef.current = window.setTimeout(() => {
          advanceTimeoutRef.current = null;
          advanceToNextQuestion();
        }, CORRECT_FLASH_MS);
      } else {
        playWrong(storeRef.current.preferences.soundEnabled);
      }
    },
    [advanceToNextQuestion]
  );

  const handleContinueFromExplanation = useCallback(() => {
    const fb = feedbackRef.current;
    if (phaseRef.current !== "running" || !fb || fb.correct) return;
    if (performance.now() < fb.unlockAtMs) return;
    playTick(storeRef.current.preferences.soundEnabled);
    advanceToNextQuestion();
  }, [advanceToNextQuestion]);

  const handleToggleSound = useCallback(() => {
    const nextEnabled = !storeRef.current.preferences.soundEnabled;
    const nextStore = savePreferences(storeRef.current, {
      soundEnabled: nextEnabled,
    });
    storeRef.current = nextStore;
    setStore(nextStore);
    if (nextEnabled) {
      playTick(true);
    }
  }, []);

  const handleSelectTrack = useCallback((trackId: string) => {
    const nextStore = savePreferences(storeRef.current, {
      selectedTrackId: trackId,
    });
    storeRef.current = nextStore;
    setStore(nextStore);
    playTick(nextStore.preferences.soundEnabled);
  }, []);

  const handleSelectMode = useCallback((mode: GameMode) => {
    const nextStore = savePreferences(storeRef.current, {
      selectedMode: mode,
    });
    storeRef.current = nextStore;
    setStore(nextStore);
    playTick(nextStore.preferences.soundEnabled);
  }, []);

  // Cleanup timers on unmount.
  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  // Global keyboard-first controls.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;

      const target = event.target as HTMLElement | null;
      const isInteractiveTarget = Boolean(
        target?.closest("button, a, input, textarea, select")
      );
      const key = event.key.toLowerCase();
      const currentPhase = phaseRef.current;

      if (currentPhase === "lobby") {
        if ((key === "enter" || key === " ") && !isInteractiveTarget) {
          event.preventDefault();
          startRun();
        }
        return;
      }

      if (currentPhase === "results") {
        if (key === "r") {
          event.preventDefault();
          startRun(runModeRef.current);
        } else if (key === "escape") {
          event.preventDefault();
          goLobby();
        } else if (key === "enter" && !isInteractiveTarget) {
          event.preventDefault();
          startRun(runModeRef.current);
        }
        return;
      }

      // Active run phase
      if (key === "escape") {
        event.preventDefault();
        goLobby();
        return;
      }

      if (key === "r") {
        event.preventDefault();
        startRun(runModeRef.current);
        return;
      }

      const fb = feedbackRef.current;
      if (fb !== null) {
        if (!fb.correct && (key === "enter" || key === " ")) {
          event.preventDefault();
          handleContinueFromExplanation();
        }
        return;
      }

      const indexMap: Record<string, number> = {
        "1": 0,
        "2": 1,
        "3": 2,
        "4": 3,
        a: 0,
        b: 1,
        c: 2,
        d: 3,
      };
      if (key in indexMap) {
        event.preventDefault();
        handleSelectAnswer(indexMap[key]);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goLobby, handleContinueFromExplanation, handleSelectAnswer, startRun]);

  const penaltyCount = useMemo(
    () => splits.filter((s) => !s.correct).length,
    [splits]
  );

  const recentRuns = useMemo(
    () => store.history.filter((r) => r.trackId === selectedTrack.id),
    [store.history, selectedTrack.id]
  );

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col px-4 pb-6 sm:px-6">
      <Header
        mode={selectedMode}
        personalBestMs={hydrated ? headerPbMs : null}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        onGoLobby={goLobby}
        inRun={phase === "running"}
        accent={selectedTrack.accent}
      />

      {phase === "lobby" && (
        <LobbyView
          tracks={TRACKS}
          comingSoonTracks={COMING_SOON_TRACKS}
          selectedTrack={selectedTrack}
          selectedMode={selectedMode}
          utcDate={utcDate}
          streak={effectiveStreak}
          todayEntry={todayEntry}
          sprintBestMs={hydrated ? trackStats.sprintBestMs : null}
          dailyBestMs={hydrated ? trackStats.dailyBestMs : null}
          recentRuns={hydrated ? recentRuns : []}
          onSelectTrack={handleSelectTrack}
          onSelectMode={handleSelectMode}
          onStartRun={() => startRun()}
        />
      )}

      {phase === "running" && runQuestions[currentIndex] && (
        <ActiveRunView
          track={selectedTrack}
          mode={runMode}
          dailyDate={runDailyDate}
          questions={runQuestions}
          currentIndex={currentIndex}
          splits={splits}
          elapsedRawMs={elapsedRawMs}
          currentSplitMs={currentSplitMs}
          penaltyCount={penaltyCount}
          feedback={feedback}
          onSelectAnswer={handleSelectAnswer}
          onContinue={handleContinueFromExplanation}
          onRestart={() => startRun(runMode)}
          onExit={goLobby}
        />
      )}

      {phase === "results" && lastResult && (
        <ResultView
          record={lastResult}
          track={selectedTrack}
          streak={
            lastResult.mode === "daily"
              ? lastResult.streakAfterRun ?? effectiveStreak
              : effectiveStreak
          }
          onRunAgain={() => startRun(lastResult.mode)}
          onGoLobby={goLobby}
        />
      )}
    </div>
  );
}
