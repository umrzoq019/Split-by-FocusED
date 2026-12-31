/** Stems that differ only in their numbers count as the same pattern. */
export const patternKey = (stem: string): string => stem.toLowerCase().replace(/-?\d+(\.\d+)?/g, "#");

/** Round-robin over patterns, keeping the incoming order: no pattern repeats until all others were used. */
export function diversify<T extends { stem: string }>(queue: readonly T[]): T[] {
  const groups = new Map<string, T[]>();
  for (const q of queue) {
    const k = patternKey(q.stem);
    const g = groups.get(k);
    if (g) g.push(q);
    else groups.set(k, [q]);
  }
  const lists = [...groups.values()];
  const out: T[] = [];
  for (let i = 0; out.length < queue.length; i++) for (const g of lists) if (i < g.length) out.push(g[i]);
  return out;
}
