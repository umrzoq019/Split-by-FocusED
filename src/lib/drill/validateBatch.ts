import katex from "katex";
import { splitMath } from "./mathSplit";
import { splitFigure } from "./figure";
import { acceptedValues } from "./answer";

export interface NewQuestion {
  id: string;
  domain: string;
  skill: string;
  difficulty: string;
  question_type: string;
  stem: string;
  choices: Record<string, string>;
  answer: string;
  explanation: string;
  desmos_tip: string;
  watch_out: string;
  active: boolean;
}

const DOMAINS = ["Algebra", "Advanced Math", "Geometry and Trigonometry", "Problem-Solving and Data Analysis"];
const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
export const stemKey = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

export const MAX_PER_PATTERN = 6;
/** Questions that differ only in numbers or plus/minus signs are one pattern. */
export const strictPattern = (s: string) => s.toLowerCase().replace(/[0-9]+(\.[0-9]+)?|[-+−$]/g, "").replace(/\s+/g, " ");

function mathError(text: string): string | null {
  // a single backslash in JSON turns \frac into a form feed, \times into a tab, and so on
  if (/[\b\f\t\r\v]/.test(text)) return "control character (use double backslashes in JSON)";
  for (const p of splitMath(text))
    if (p.math)
      try {
        katex.renderToString(p.value, { throwOnError: true, strict: false });
      } catch {
        return `bad math: ${p.value.slice(0, 40)}`;
      }
  return null;
}

/** Pure check of a pasted batch. Nothing is written when `errors` is non-empty. */
export function validateBatch(json: string, existing: { id: string; stem: string }[]): { rows: NewQuestion[]; errors: string[] } {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch (e) {
    return { rows: [], errors: [`invalid JSON: ${(e as Error).message}`] };
  }
  if (!Array.isArray(data) || data.length === 0 || data.length > 200) return { rows: [], errors: ["paste an array of 1 to 200 questions"] };
  const ids = new Set(existing.map((q) => q.id));
  const stems = new Set(existing.map((q) => stemKey(q.stem)));
  const patterns = new Map<string, number>();
  for (const q of existing) patterns.set(strictPattern(q.stem), (patterns.get(strictPattern(q.stem)) ?? 0) + 1);
  const rows: NewQuestion[] = [];
  const errors: string[] = [];
  data.forEach((raw: Record<string, unknown>, i) => {
    const r = raw ?? {};
    const choices: Record<string, string> = {};
    if (r.question_type === "mcq")
      for (const k of ["A", "B", "C", "D"]) choices[k] = str((r.choices as Record<string, unknown> | undefined)?.[k]);
    const q: NewQuestion = {
      id: str(r.id), domain: str(r.domain), skill: str(r.skill) || "General", difficulty: str(r.difficulty),
      question_type: str(r.question_type), stem: str(r.stem), choices, answer: str(r.answer),
      explanation: str(r.explanation), desmos_tip: str(r.desmos_tip), watch_out: str(r.watch_out), active: r.active !== false,
    };
    const bad: string[] = [];
    if (!q.id) bad.push("missing id");
    else if (ids.has(q.id)) bad.push("duplicate id");
    if (!q.stem) bad.push("missing stem");
    else if (stems.has(stemKey(q.stem))) bad.push("duplicate question text");
    if (!DOMAINS.includes(q.domain)) bad.push("unknown domain");
    if (!["Easy", "Medium", "Hard"].includes(q.difficulty)) bad.push("difficulty must be Easy, Medium or Hard");
    if (q.question_type === "mcq") {
      if (Object.values(choices).some((c) => !c)) bad.push("needs choices A-D");
      if (!["A", "B", "C", "D"].includes(q.answer)) bad.push("answer must be A-D");
    } else if (q.question_type === "spr") {
      if (!acceptedValues(q.answer).length) bad.push("answer is not a number");
    } else bad.push("question_type must be mcq or spr");
    const math = [splitFigure(q.stem).text, q.explanation, q.desmos_tip, q.watch_out, ...Object.values(choices)].map(mathError).find(Boolean);
    if (math) bad.push(math);
    if (splitFigure(q.stem).error) bad.push("bad figure spec");
    const k = strictPattern(q.stem);
    patterns.set(k, (patterns.get(k) ?? 0) + 1);
    if ((patterns.get(k) ?? 0) > MAX_PER_PATTERN) bad.push(`more than ${MAX_PER_PATTERN} of this pattern`);
    ids.add(q.id);
    stems.add(stemKey(q.stem));
    if (bad.length) errors.push(`#${i + 1} ${q.id}: ${bad.join(", ")}`);
    else rows.push(q);
  });
  return { rows, errors };
}
