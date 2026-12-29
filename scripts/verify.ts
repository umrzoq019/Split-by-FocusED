import { readFileSync } from "fs";
import { prepareBank, filterBase, subtopicCounts, buildQueue } from "../src/lib/drill/pool";
import { acceptedValues, checkAnswer } from "../src/lib/drill/answer";
import { DEFAULT_CONFIG } from "../src/lib/drill/config";
import { SUBTOPICS } from "../src/lib/normalizeSubtopic";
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
