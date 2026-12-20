import type { PersonalBest } from "@/types/drill";

const PB = "split_drill_pb_v1";
const MISSED = "split_drill_missed_v1";
const FLAGS = "split_drill_flags_v1";

function read<T>(k: string, d: T): T {
  try {
    const r = localStorage.getItem(k);
    return r ? (JSON.parse(r) as T) : d;
  } catch {
    return d;
  }
}
function write(k: string, v: unknown) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {}
}

export const getPbs = () => read<Record<string, PersonalBest>>(PB, {});
/** Returns true if new best (score, tie-break pace). */
export function savePb(key: string, pb: PersonalBest): boolean {
  const all = getPbs();
  const prev = all[key];
  if (!prev || pb.score > prev.score || (pb.score === prev.score && pb.pace > prev.pace)) {
    all[key] = pb;
    write(PB, all);
    return true;
  }
  return false;
}
export const getMissed = () => read<string[]>(MISSED, []);
export function updateMissed(missedIds: string[], solvedIds: string[]) {
  const set = new Set(getMissed());
  solvedIds.forEach((i) => set.delete(i));
  missedIds.forEach((i) => set.add(i));
  write(MISSED, [...set].slice(-500));
}
export const getFlags = () => read<string[]>(FLAGS, []);
export function toggleFlag(id: string): boolean {
  const s = new Set(getFlags());
  const on = !s.has(id);
  if (on) s.add(id);
  else s.delete(id);
  write(FLAGS, [...s]);
  return on;
}
