import type { BankFile, BankQuestion, DrillConfig, DrillQuestion } from "@/types/drill";
import { acceptedValues } from "./answer";
import { DOMAIN_KEY, normalizeSubtopic } from "@/lib/normalizeSubtopic";

/** Normalize once at load. */
export function prepareBank(file: BankFile): DrillQuestion[] {
  // A bank with Easy rows has real tiers, so the buttons mean exactly what they say.
  const literalTiers = file.questions.some((q) => q.difficulty === "Easy");
  return file.questions
    .filter((q: BankQuestion) => q.question_type === "mcq" || acceptedValues(q.answer).length > 0) // drop SPR rows with truncated answers
    .map((q: BankQuestion) => ({
      ...q,
      literalTiers,
      domainKey: DOMAIN_KEY[q.domain],
      subtopic: normalizeSubtopic(q.domain, q.skill),
      stemLen: q.stem.length,
    }));
}

export function matchesDifficulty(q: DrillQuestion, d: DrillConfig["difficulty"]): boolean {
  if (q.literalTiers && d !== "all")
    return q.difficulty === (d === "easy-peasy" ? "Easy" : d === "medium-hard" ? "Medium" : "Hard");
  if (d === "all") return true;
  if (d === "easy-peasy") return q.difficulty === "Easy" || (q.is_official_college_board && q.difficulty === "Medium");
  if (d === "medium-hard")
    return q.difficulty === "Easy" || q.difficulty === "Medium" || (q.is_official_college_board && q.difficulty === "Hard");
  return q.difficulty === "Hard";
}

/** Filter ignoring subtopic (used for per-subtopic counts). */
export function filterBase(bank: DrillQuestion[], c: DrillConfig, ignoreSubtopic = false): DrillQuestion[] {
  return bank.filter(
    (q) =>
      matchesDifficulty(q, c.difficulty) &&
      (c.domain === "all" || q.domainKey === c.domain) &&
      (ignoreSubtopic || c.subtopic === "all" || q.subtopic === c.subtopic) &&
      (c.format === "all" || q.question_type === c.format) &&
      (c.diagrams ? q.requires_figure : !q.requires_figure)
  );
}

export function subtopicCounts(bank: DrillQuestion[], c: DrillConfig): Record<string, number> {
  const out: Record<string, number> = {};
  for (const q of filterBase(bank, c, true)) out[q.subtopic] = (out[q.subtopic] ?? 0) + 1;
  return out;
}

export function shuffle<T>(a: readonly T[]): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

/** Session queue: no repeats; easy-peasy is shuffled then bucketed MCQ-first / shorter stems first. */
export function buildQueue(pool: DrillQuestion[], c: DrillConfig): DrillQuestion[] {
  const s = shuffle(pool);
  if (c.difficulty !== "easy-peasy") return s;
  const key = (q: DrillQuestion) => (q.question_type === "mcq" ? 0 : 10) + Math.min(9, Math.floor(q.stemLen / 90));
  return s.sort((a, b) => key(a) - key(b));
}

export function countForDifficulty(bank: DrillQuestion[], c: DrillConfig): number {
  return filterBase(bank, c).length;
}
