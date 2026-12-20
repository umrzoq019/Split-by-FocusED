import type { GameMode, Question, Track } from "@/types/split";

export const SPRINT_QUESTION_COUNT = 10;
export const DAILY_QUESTION_COUNT = 5;

/** FNV-1a 32-bit hash for stable cross-browser seeding. */
function hashString(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** Deterministic PRNG (Mulberry32). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Selects questions for a run.
 * - `daily`: deterministic UTC-date seed so every player worldwide gets the exact same 5 questions.
 * - `sprint`: fresh random selection of up to 10 questions.
 */
export function selectQuestionsForRun(
  track: Track,
  mode: GameMode,
  utcDate: string
): Question[] {
  const pool = track.questions;
  if (mode === "daily") {
    const seed = hashString(`${track.id}:daily:${utcDate}`);
    const rng = mulberry32(seed);
    return shuffleWithRng(pool, rng).slice(0, Math.min(DAILY_QUESTION_COUNT, pool.length));
  }

  return shuffleWithRng(pool, Math.random).slice(
    0,
    Math.min(SPRINT_QUESTION_COUNT, pool.length)
  );
}
