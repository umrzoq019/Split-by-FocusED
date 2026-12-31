import type { DomainKey } from "@/types/drill";
import { SUBTOPICS } from "./normalizeSubtopic";

/** Public FocusED origin (the parent platform these practice links open). */
export const FOCUSED_ORIGIN = "https://focused-edu.vercel.app";

/** FocusED SAT Math domain slugs (`app/lib/sat-study-links.mjs`). */
export const FOCUSED_MATH_UNIT: Record<DomainKey, string> = {
  algebra: "algebra",
  advanced: "advanced-math",
  geometry: "geometry-trigonometry",
  psda: "problem-solving-data",
};

/**
 * Number of statically generated FocusED drill sets per SAT Math domain
 * (algebra 9, advanced-math 9, geometry-trigonometry 5, problem-solving-data 5).
 * Keep links inside those pages so a weak point never lands on a 404.
 */
export const FOCUSED_DRILL_SET_COUNT: Record<DomainKey, number> = {
  algebra: 9,
  advanced: 9,
  geometry: 5,
  psda: 5,
};

export const FOCUSED_SAT_MATH_HREF = `${FOCUSED_ORIGIN}/mock-exams/sat`;
export const FOCUSED_SAT_DRILLS_HREF = `${FOCUSED_ORIGIN}/mock-exams`;

/** Split's subtopic list is the single source of truth for which domain a subtopic belongs to. */
export function domainOfSubtopic(subtopic: string): DomainKey | null {
  for (const key of Object.keys(SUBTOPICS) as DomainKey[]) {
    if (SUBTOPICS[key].includes(subtopic)) return key;
  }
  return null;
}

/** Direct URL of a FocusED SAT Math drill set for one Split domain. */
export function focusedDrillUrl(domain: DomainKey, set = 1): string {
  const max = FOCUSED_DRILL_SET_COUNT[domain];
  const n = Math.min(Math.max(1, Math.trunc(Number.isFinite(set) ? set : 1)), max);
  return `${FOCUSED_ORIGIN}/mock-exams/drill/math/${FOCUSED_MATH_UNIT[domain]}/${n}`;
}

export interface FocusedPracticeLink {
  domain: DomainKey;
  url: string;
  /** Ready-to-render link text, e.g. "Practice Linear Functions on FocusED". */
  label: string;
}

/** FocusED practice link for a Split subtopic, or null when the label is unknown. */
export function focusedPracticeForSubtopic(subtopic: string): FocusedPracticeLink | null {
  const domain = domainOfSubtopic(subtopic);
  if (!domain) return null;
  return {
    domain,
    url: focusedDrillUrl(domain),
    label: `Practice ${subtopic} on FocusED`,
  };
}
