import { test } from "node:test";
import assert from "node:assert/strict";
import { splitMath } from "../src/lib/drill/mathSplit";
import { splitFigure } from "../src/lib/drill/figure";
import { acceptedValues } from "../src/lib/drill/answer";
import { parseChallenge } from "../src/lib/drill/challenge";
import { diversify } from "../src/lib/drill/diversify";
import { validateBatch } from "../src/lib/drill/validateBatch";

test("prices stay text, formulas become math", () => {
  assert.equal(splitMath("Pay $12 and $7 now").filter((p) => p.math).length, 0);
  assert.equal(splitMath("Solve $x+1=2$").filter((p) => p.math).length, 1);
});

test("figure specs parse, broken ones are flagged", () => {
  assert.equal(splitFigure('Q [[fig:{"type":"sector","angle":90,"radius":"4"}]]').figure?.type, "sector");
  assert.equal(splitFigure('Q [[fig:{"type":"nope"}]]').error, true);
});

test("fraction and decimal answers", () => {
  assert.ok(acceptedValues("2/5 (0.4)").some((v) => Math.abs(v - 0.4) < 1e-9));
});

test("challenge links are sanitised", () => {
  assert.deepEqual(parseChallenge("?c=a-1,a-1,<x>,b_2&beat=99"), { ids: ["a-1", "b_2"], beat: 0 });
  assert.equal(parseChallenge("?mode=time"), null);
});

test("same pattern is spread out", () => {
  const out = diversify([{ stem: "add 1" }, { stem: "add 2" }, { stem: "area 3" }]);
  assert.equal(out[1].stem, "area 3");
});

test("import rejects a seventh copy of a pattern", () => {
  const rows = Array.from({ length: 7 }, (_, i) => ({ id: `t-${i}`, domain: "Algebra", difficulty: "Easy", question_type: "spr", stem: `What is $${i + 2} + 1$?`, answer: `${i + 3}` }));
  const r = validateBatch(JSON.stringify(rows), []);
  assert.equal(r.rows.length, 6);
  assert.match(r.errors[0], /pattern/);
});
