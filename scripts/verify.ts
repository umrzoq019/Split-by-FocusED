import { readFileSync } from "fs";
import { prepareBank, filterBase, subtopicCounts, buildQueue } from "../src/lib/drill/pool";
import { acceptedValues, checkAnswer } from "../src/lib/drill/answer";
import { DEFAULT_CONFIG } from "../src/lib/drill/config";
import { SUBTOPICS } from "../src/lib/normalizeSubtopic";
import {
  FOCUSED_DRILL_SET_COUNT,
  FOCUSED_MATH_UNIT,
  FOCUSED_ORIGIN,
  focusedDrillUrl,
  focusedPracticeForSubtopic,
} from "../src/lib/focusedLinks";
import { SPLIT_THEMES } from "../src/lib/themes";
import type { DrillConfig, DrillDifficulty, DomainKey } from "../src/types/drill";

const bank = prepareBank(JSON.parse(readFileSync("public/data/focused_sat_math_bank.json", "utf8")));
const diffs: DrillDifficulty[] = ["easy-peasy", "medium-hard", "stressing"];
const doms = Object.keys(SUBTOPICS) as DomainKey[];
let combos = 0, empty = 0, bad = 0;
console.log("bank", bank.length);
for (const diff of diffs) {
  for (const diagrams of [false, true]) {
    const c: DrillConfig = { ...DEFAULT_CONFIG, difficulty: diff, diagrams };
    console.log(diff, diagrams ? "diagrams" : "text-only", filterBase(bank, c).length, "| incl. both:", bank.filter((q) => filterBase([q], { ...c, diagrams: q.requires_figure }).length).length);
  }
}
for (const diff of diffs) for (const fmt of ["all", "mcq", "spr"] as const) for (const dom of ["all", ...doms] as const) {
  const subs = dom === "all" ? ["all"] : ["all", ...SUBTOPICS[dom]];
  for (const sub of subs) {
    combos++;
    const c: DrillConfig = { ...DEFAULT_CONFIG, difficulty: diff, format: fmt, domain: dom, subtopic: sub };
    const pool = filterBase(bank, c);
    if (!pool.length) { empty++; continue; }
    const q = buildQueue(pool, c);
    if (q.length !== pool.length || new Set(q.map((x) => x.id)).size !== q.length) bad++;
  }
}
console.log({ combos, emptyPools: empty, badQueues: bad });
const sub = subtopicCounts(bank, { ...DEFAULT_CONFIG, difficulty: "stressing" });
console.log("stressing subtopic counts", sub);
// SPR checker: every answer must accept itself via first parsed value
let fail = 0;
for (const q of bank.filter((x) => x.question_type === "spr")) {
  const v = acceptedValues(q.answer);
  if (!v.length || !checkAnswer(q, String(v[0]))) { fail++; if (fail < 8) console.log("SPR parse fail:", JSON.stringify(q.answer)); }
}
console.log("spr parse failures", fail, "/", bank.filter((x) => x.question_type === "spr").length);
// Regression: every FocusED plain skill label must normalize to a real subtopic, not an "Other" bucket.
const fed = bank.filter((q) => q.id.startsWith("fed-"));
const fedCounts: Record<string, number> = {};
for (const q of fed) fedCounts[q.subtopic] = (fedCounts[q.subtopic] ?? 0) + 1;
const fedOther = fed.filter((q) => q.subtopic.startsWith("Other "));
console.log("fed subtopic counts", fedCounts);
if (fedOther.length) throw new Error(`${fedOther.length} FocusED questions fell into Other subtopics: ${JSON.stringify(fedOther.slice(0, 5).map((q) => [q.id, q.skill]))}`);

// Regression: every Split subtopic links to an existing FocusED SAT Math drill set (after each session).
let linkedSubs = 0;
for (const dom of doms) {
  for (const name of SUBTOPICS[dom]) {
    const link = focusedPracticeForSubtopic(name);
    const expected = `${FOCUSED_ORIGIN}/mock-exams/drill/math/${FOCUSED_MATH_UNIT[dom]}/1`;
    if (!link || link.domain !== dom || link.url !== expected) throw new Error(`FocusED practice link for ${name} should be ${expected}`);
    linkedSubs++;
  }
  if (focusedDrillUrl(dom, 0) !== focusedDrillUrl(dom, 1)) throw new Error(`set numbers below 1 must clamp for ${dom}`);
  if (focusedDrillUrl(dom, 999) !== focusedDrillUrl(dom, FOCUSED_DRILL_SET_COUNT[dom])) throw new Error(`set numbers above the generated range must clamp for ${dom}`);
  if (!focusedDrillUrl(dom, 2).endsWith(`/mock-exams/drill/math/${FOCUSED_MATH_UNIT[dom]}/2`)) throw new Error(`unexpected FocusED drill URL for ${dom}`);
}
if (focusedPracticeForSubtopic("Not A Subtopic") !== null) throw new Error("unknown subtopics must not get a guessed FocusED link");
console.log("FocusED practice links", linkedSubs, "/", linkedSubs, "subtopics mapped");

// Regression: both apps share the same looks; every theme keeps accent-button text readable (WCAG AA).
const chan = (v: number) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = (hex: string) => {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error(`theme colour must be #rrggbb: ${hex}`);
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return 0.2126 * chan(r) + 0.7152 * chan(g) + 0.0722 * chan(b);
};
const contrast = (a: string, b: string) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
const themeIds = new Set(SPLIT_THEMES.map((t) => t.id));
for (const id of ["focused", "focused-light", "focused-dark", "focused-blue", "focused-purple", "focused-ink", "serika", "vscode", "carbon", "nord", "paper"]) {
  if (!themeIds.has(id)) throw new Error(`Split theme missing: ${id}`);
}
if (new Set(SPLIT_THEMES.map((t) => t.id)).size !== SPLIT_THEMES.length) throw new Error("duplicate Split theme id");
for (const t of SPLIT_THEMES) {
  if (t.scheme !== "dark" && t.scheme !== "light") throw new Error(`theme ${t.id} needs a scheme`);
  if (contrast(t.text, t.bg) < 4.5) throw new Error(`theme ${t.id} body text is below AA on its background`);
  if (contrast(t.accentText, t.accent) < 4.5) throw new Error(`theme ${t.id} accent text is below AA on its accent`);
}
console.log("Split themes", SPLIT_THEMES.length, "registered (FocusED palettes included, accent contrast >= 4.5)");
