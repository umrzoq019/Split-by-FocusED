export type Difficulty = "easy" | "medium" | "hard";

export type GameMode = "sprint" | "daily";

export interface Question {
  id: string;
  prompt: string;
  options: [string, string, string, string];
  answerIndex: 0 | 1 | 2 | 3;
  topic: string;
  difficulty: Difficulty;
  explanation: string;
}

export interface Track {
  id: string;
  title: string;
  subtitle: string;
  accent: string;
  penaltySeconds: number;
  questions: Question[];
}

export interface ComingSoonTrack {
  id: string;
  title: string;
  subtitle: string;
  accent: string;
  status: "soon";
}

export interface SplitResult {
  questionId: string;
  prompt: string;
  options: [string, string, string, string];
  topic: string;
  difficulty: Difficulty;
  explanation: string;
  selectedIndex: number;
  answerIndex: 0 | 1 | 2 | 3;
  correct: boolean;
  /** Time spent answering this question in milliseconds (excludes explanation review pause). */
  splitMs: number;
  /** Penalty applied in milliseconds (0 if correct, penaltySeconds * 1000 if wrong). */
  penaltyMs: number;
}

export interface RunRecord {
  id: string;
  trackId: string;
  trackTitle: string;
  mode: GameMode;
  /** UTC YYYY-MM-DD for Daily 5 runs, null for Sprint 10. */
  dailyDate: string | null;
  completedAt: string;
  questionCount: number;
  correctCount: number;
  penaltyCount: number;
  penaltySecondsPerMiss: number;
  rawTimeMs: number;
  penaltyTimeMs: number;
  finalTimeMs: number;
  averageSplitMs: number;
  fastestCorrectSplitMs: number | null;
  splits: SplitResult[];
  /** Present on freshly computed results in UI; optional on persisted history records. */
  isNewPb?: boolean;
  streakAfterRun?: number;
}

export interface DailyBestEntry {
  date: string;
  finalTimeMs: number;
  correctCount: number;
  questionCount: number;
  penaltyCount: number;
  completedAt: string;
}

export interface TrackStats {
  sprintBestMs: number | null;
  sprintBestAccuracy: number | null;
  dailyBestMs: number | null;
  dailyStreak: number;
  dailyLongestStreak: number;
  lastDailyDate: string | null;
  dailyByDate: Record<string, DailyBestEntry>;
}

export interface SplitPreferences {
  soundEnabled: boolean;
  selectedTrackId: string;
  selectedMode: GameMode;
}

export interface SplitStore {
  version: 1;
  preferences: SplitPreferences;
  statsByTrack: Record<string, TrackStats>;
  history: RunRecord[];
}
