export function normalizeDifficulty(raw: string): "easy-peasy" | "medium-hard" | "stressing" {
  const d = (raw || "").toLowerCase();
  if (d.includes("stress")) return "stressing";
  if (d.includes("easy")) return "easy-peasy";
  return "medium-hard";
}

export function normalizeMode(raw: string): "time" | "questions" | "zen" | "retry" | "sprint" | "daily" {
  const m = (raw || "").toLowerCase();
  if (m === "time" || m === "questions" || m === "zen" || m === "retry" || m === "sprint" || m === "daily") {
    return m;
  }
  return "questions";
}

/** Matches the server trigger formula: level = floor(sqrt(xp / 100)) + 1 */
export function levelProgress(xp: number): {
  level: number;
  curXp: number;
  nextXp: number;
  pct: number;
} {
  const safe = Math.max(0, Math.floor(xp));
  const level = Math.floor(Math.sqrt(safe / 100)) + 1;
  const start = (level - 1) * (level - 1) * 100;
  const end = level * level * 100;
  const span = Math.max(1, end - start);
  return {
    level,
    curXp: safe - start,
    nextXp: end - start,
    pct: Math.min(100, Math.round(((safe - start) / span) * 100)),
  };
}
