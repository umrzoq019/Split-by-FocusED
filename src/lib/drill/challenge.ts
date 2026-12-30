/** A challenge link carries the exact questions of a run: /?c=id1,id2&beat=4 */
export interface Challenge {
  ids: string[];
  beat: number;
}

export const MAX_CHALLENGE = 30;
const ID = /^[\w.-]{1,100}$/;

export function parseChallenge(search: string): Challenge | null {
  const p = new URLSearchParams(search);
  const ids = [...new Set((p.get("c") ?? "").split(",").filter((x) => ID.test(x)))].slice(0, MAX_CHALLENGE);
  if (!ids.length) return null;
  const beat = Math.floor(Number(p.get("beat")));
  return { ids, beat: beat >= 0 && beat <= ids.length ? beat : 0 };
}

export function challengeUrl(origin: string, ids: string[], beat: number): string {
  return `${origin}/?c=${ids.map(encodeURIComponent).join(",")}&beat=${beat}`;
}
