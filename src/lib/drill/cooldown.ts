const KEY = "split_recent_ids_v1";
export const COOLDOWN_SIZE = 15;

export function getRecentIds(): string[] {
  try {
    const raw = localStorage.getItem(KEY);
    const arr = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(arr) ? arr.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function pushRecentId(id: string): void {
  if (!id) return;
  try {
    const prev = getRecentIds().filter((x) => x !== id);
    const next = [...prev, id].slice(-COOLDOWN_SIZE);
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

/**
 * Keeps questions out of rotation until at least 15 other questions have appeared.
 * Falls back gracefully when a filtered pool is smaller than COOLDOWN_SIZE.
 */
export function orderWithCooldown<T extends { id: string }>(items: T[]): T[] {
  if (items.length <= 1) return items;
  const recent = getRecentIds();
  const recentSet = new Set(recent);
  const fresh = items.filter((q) => !recentSet.has(q.id));
  const stale = items.filter((q) => recentSet.has(q.id));
  // If pool is large enough, put fresh questions strictly first and least-recent after
  stale.sort((a, b) => recent.indexOf(a.id) - recent.indexOf(b.id));
  return [...fresh, ...stale];
}
