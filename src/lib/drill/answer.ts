import type { DrillQuestion } from "@/types/drill";

const clean = (s: string) => s.replace(/[−–—]/g, "-").replace(/,(?=\d{3}\b)/g, "").trim();

function toNum(t: string): number | null {
  const s = clean(t).replace(/^\(|\)$/g, "").replace(/\s+/g, "");
  if (/^-?\d*\.?\d+$/.test(s)) return parseFloat(s);
  const m = s.match(/^(-?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/);
  if (m && parseFloat(m[2]) !== 0) return parseFloat(m[1]) / parseFloat(m[2]);
  return null;
}

/** Accepted values parsed from answer strings like "2/5 (0.4)", "10 or 16", "14, -5, or -4". */
export function acceptedValues(answer: string): number[] {
  const vals: number[] = [];
  const a = clean(answer);
  // parenthesised alternates / "or" lists
  const parts = a
    .replace(/\(or\s*/gi, "(")
    .split(/\(|\)|\bor\b|;|,(?!\d{3})/i)
    .map((p) => p.trim())
    .filter(Boolean);
  for (const p of parts) {
    const n = toNum(p);
    if (n !== null) vals.push(n);
  }
  // PDF mixed-fraction artifact: "6 5" => 6/5
  const mixed = a.match(/^(-?\d+)\s+(\d+)(?:\s|$)/);
  if (mixed && parseFloat(mixed[2]) !== 0) vals.push(parseFloat(mixed[1]) / parseFloat(mixed[2]));
  return vals;
}

export function checkAnswer(q: DrillQuestion, given: string): boolean {
  const g = given.trim();
  if (!g) return false;
  if (q.question_type === "mcq") return g.toUpperCase() === q.answer.trim().toUpperCase();
  const n = toNum(g);
  if (n === null) return clean(g) === clean(q.answer);
  return acceptedValues(q.answer).some((v) => Math.abs(v - n) < 1e-3 + Math.abs(v) * 1e-3);
}

export function displayAnswer(q: DrillQuestion): string {
  return q.question_type === "mcq" ? `${q.answer}. ${q.choices[q.answer] ?? ""}` : q.answer;
}
