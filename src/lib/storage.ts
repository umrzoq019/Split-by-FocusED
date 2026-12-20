import { DEFAULT_TRACK_ID } from "@/data/tracks";
import type {
  GameMode,
  RunRecord,
  SplitPreferences,
  SplitStore,
  TrackStats,
} from "@/types/split";
import { getPreviousUtcDateString } from "./format";

const STORAGE_KEY = "split_focused_v1";
const MAX_HISTORY = 30;

export function createEmptyTrackStats(): TrackStats {
  return {
    sprintBestMs: null,
    sprintBestAccuracy: null,
    dailyBestMs: null,
    dailyStreak: 0,
    dailyLongestStreak: 0,
    lastDailyDate: null,
    dailyByDate: {},
  };
}

export function createDefaultStore(): SplitStore {
  return {
    version: 1,
    preferences: {
      soundEnabled: false,
      selectedTrackId: DEFAULT_TRACK_ID,
      selectedMode: "sprint",
    },
    statsByTrack: {},
    history: [],
  };
}

export function loadStore(): SplitStore {
  if (typeof window === "undefined") {
    return createDefaultStore();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultStore();
    const parsed = JSON.parse(raw) as Partial<SplitStore>;
    if (!parsed || parsed.version !== 1) return createDefaultStore();

    const defaults = createDefaultStore();
    const mode: GameMode =
      parsed.preferences?.selectedMode === "daily" ? "daily" : "sprint";

    return {
      version: 1,
      preferences: {
        soundEnabled: Boolean(parsed.preferences?.soundEnabled),
        selectedTrackId:
          typeof parsed.preferences?.selectedTrackId === "string"
            ? parsed.preferences.selectedTrackId
            : defaults.preferences.selectedTrackId,
        selectedMode: mode,
      },
      statsByTrack:
        parsed.statsByTrack && typeof parsed.statsByTrack === "object"
          ? parsed.statsByTrack
          : {},
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, MAX_HISTORY) : [],
    };
  } catch {
    return createDefaultStore();
  }
}

function persistStore(store: SplitStore): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota or private-mode errors gracefully.
  }
}

export function getTrackStats(store: SplitStore, trackId: string): TrackStats {
  const existing = store.statsByTrack[trackId];
  if (!existing) return createEmptyTrackStats();
  return {
    ...createEmptyTrackStats(),
    ...existing,
    dailyByDate: existing.dailyByDate ?? {},
  };
}

/**
 * Computes active streak as of `todayUtc`. If the user missed yesterday and hasn't
 * completed today yet, the displayed streak resets to 0.
 */
export function getEffectiveStreak(stats: TrackStats, todayUtc: string): number {
  if (!stats.lastDailyDate || stats.dailyStreak <= 0) return 0;
  const yesterdayUtc = getPreviousUtcDateString(todayUtc);
  if (stats.lastDailyDate === todayUtc || stats.lastDailyDate === yesterdayUtc) {
    return stats.dailyStreak;
  }
  return 0;
}

export function savePreferences(
  current: SplitStore,
  partial: Partial<SplitPreferences>
): SplitStore {
  const next: SplitStore = {
    ...current,
    preferences: {
      ...current.preferences,
      ...partial,
    },
  };
  persistStore(next);
  return next;
}

export function recordRunResult(
  current: SplitStore,
  rawRecord: RunRecord
): { store: SplitStore; record: RunRecord } {
  const prevStats = getTrackStats(current, rawRecord.trackId);
  const nextStats: TrackStats = {
    ...prevStats,
    dailyByDate: { ...prevStats.dailyByDate },
  };

  let isNewPb = false;
  let streakAfterRun = prevStats.dailyStreak;

  if (rawRecord.mode === "sprint") {
    if (
      prevStats.sprintBestMs === null ||
      rawRecord.finalTimeMs < prevStats.sprintBestMs
    ) {
      isNewPb = true;
      nextStats.sprintBestMs = rawRecord.finalTimeMs;
      nextStats.sprintBestAccuracy = rawRecord.correctCount;
    }
  } else if (rawRecord.dailyDate) {
    const today = rawRecord.dailyDate;
    if (
      prevStats.dailyBestMs === null ||
      rawRecord.finalTimeMs < prevStats.dailyBestMs
    ) {
      isNewPb = true;
      nextStats.dailyBestMs = rawRecord.finalTimeMs;
    }

    const existingToday = prevStats.dailyByDate[today];
    if (!existingToday || rawRecord.finalTimeMs < existingToday.finalTimeMs) {
      nextStats.dailyByDate[today] = {
        date: today,
        finalTimeMs: rawRecord.finalTimeMs,
        correctCount: rawRecord.correctCount,
        questionCount: rawRecord.questionCount,
        penaltyCount: rawRecord.penaltyCount,
        completedAt: rawRecord.completedAt,
      };
    }

    if (prevStats.lastDailyDate === today) {
      streakAfterRun = Math.max(1, prevStats.dailyStreak);
    } else if (prevStats.lastDailyDate === getPreviousUtcDateString(today)) {
      streakAfterRun = prevStats.dailyStreak + 1;
    } else {
      streakAfterRun = 1;
    }
    nextStats.dailyStreak = streakAfterRun;
    nextStats.dailyLongestStreak = Math.max(
      prevStats.dailyLongestStreak,
      streakAfterRun
    );
    nextStats.lastDailyDate = today;
  }

  const record: RunRecord = {
    ...rawRecord,
    isNewPb,
    streakAfterRun: rawRecord.mode === "daily" ? streakAfterRun : undefined,
  };

  const nextStore: SplitStore = {
    ...current,
    statsByTrack: {
      ...current.statsByTrack,
      [rawRecord.trackId]: nextStats,
    },
    history: [record, ...current.history].slice(0, MAX_HISTORY),
  };

  persistStore(nextStore);
  return { store: nextStore, record };
}
