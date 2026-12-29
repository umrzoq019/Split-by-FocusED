import type { DomainKey, RawDomain } from "@/types/drill";

export const DOMAIN_KEY: Record<RawDomain, DomainKey> = {
  Algebra: "algebra",
  "Advanced Math": "advanced",
  "Geometry and Trigonometry": "geometry",
  "Problem-Solving and Data Analysis": "psda",
};

export const DOMAIN_LABEL: Record<DomainKey, string> = {
  algebra: "Algebra",
  advanced: "Advanced Math",
  geometry: "Geometry & Trig",
  psda: "PSDA",
};

export const SUBTOPICS: Record<DomainKey, readonly string[]> = {
  algebra: [
    "Linear Functions",
    "Linear Equations (1 Var)",
    "Linear Equations (2 Var)",
    "Systems of Equations",
    "Inequalities",
    "Other Algebra",
  ],
  advanced: [
    "Nonlinear Functions",
    "Nonlinear Equations & Systems",
    "Equivalent Expressions",
    "Exponentials & Exponents",
    "Polynomials & Quadratics",
    "Other Advanced",
  ],
  geometry: [
    "Area & Volume",
    "Circles",
    "Lines, Angles & Triangles",
    "Right Triangles & Trig",
    "Other Geometry",
  ],
  psda: [
    "Percentages & Ratios",
    "Probability & Two-Way Tables",
    "Statistics & Mean/Median",
    "Rates & Units",
    "Other PSDA",
  ],
};

type Rule = readonly [RegExp, string];

// Order matters: first match wins. Official College Board skill names come
// first (exact abbreviations), then keyword rules for the TopTierPrep skills.
const RULES: Record<DomainKey, readonly Rule[]> = {
  algebra: [
    [/^lin\. eq\., 1 var|one variable|unique solution|consecutive|absolute value eq|ratio eq/i, "Linear Equations (1 Var)"],
    [/^systems?\b|^linear systems?|systems? (of|&|with)|intersection coordinates|graphed (linear )?system|infinitely many|no solution|elimination/i, "Systems of Equations"],
    [/inequalit/i, "Inequalities"],
    [/^lin\. eq\., 2 var|data tables?|parametric (line )?(x-|y-)?intercept|linear equation(s)? (in context|from)|linear equations? & data/i, "Linear Equations (2 Var)"],
    [/^lin\. functions|linear function|linear (rate|modeling|profit|table|tables)|piecewise linear|fencepost|rate of change|two linear|perpendicular|parallel lines|translated line|shifted linear|vertical shifts|parametric intercepts|collinear/i, "Linear Functions"],
    [/linear equation|word problems/i, "Linear Equations (2 Var)"],
  ],
  advanced: [
    [/^nonlin\. functions|^nonlinear functions?\b|function symmetry|composite|rational function|radical function|cubic|quartic|piecewise exponential|absolute value & symmetry|translated cubic|transformations|graph/i, "Nonlinear Functions"],
    [/^nonlin\. eq|^nonlinear equations?\b|nonlinear system|systems? of exponential|intersect|tangen|radical equation|rational equation|extraneous|line & parabola|line tangent/i, "Nonlinear Equations & Systems"],
    [/^equiv\. expressions|^equivalent expressions?\b|equivalent (exponential|quadratic)|rational (expressions|identity)|partial fractions|complex fractions|isolating|substitution|polynomial identit|dual|factoring|factor/i, "Equivalent Expressions"],
    [/expon|radicals? &|rational exponents|nth root|growth|decay/i, "Exponentials & Exponents"],
    [/quadratic|parabola|polynomial|vertex|discriminant|vieta|zeros|remainder|completing|projectile|product of|sum of|reciprocal root|symmetric/i, "Polynomials & Quadratics"],
  ],
  geometry: [
    [/^area & volume|volume|surface area|prism|pyramid|cylinder|cone|sphere|frustum|composite (area|solid)|glued|rectangle|nested|kite|hexagon|tetrahedron|area/i, "Area & Volume"],
    [/^circles$|circle|arc|chord|tangent|radius|semicircle|sector/i, "Circles"],
    [/^right triangles|trig|unit circle|cofunction|special right|right triangle|altitude|cosine|sine/i, "Right Triangles & Trig"],
    [/^lines, angles|angle|triangle|parallel|similar|congruent|polygon|intersecting|exterior|isosceles|perpendicular|indirect/i, "Lines, Angles & Triangles"],
  ],
  psda: [
    [/probab|two-way|conditional|geometric probability|frequency table/i, "Probability & Two-Way Tables"],
    [/mean|median|average|standard deviation|range|outlier|spread|scatter|margin|sampl|survey|study|experiment|correlation|confound|inference|generaliz|variab|deviation|data|population|weighted|symmetric/i, "Statistics & Mean/Median"],
    [/rate|unit|conversion|scale|map|density|speed/i, "Rates & Units"],
    [/percent|ratio|proportion|mixture|alloy|growth factor|tax|chain|compound|part-to-whole/i, "Percentages & Ratios"],
  ],
};

const OTHER: Record<DomainKey, string> = {
  algebra: "Other Algebra",
  advanced: "Other Advanced",
  geometry: "Other Geometry",
  psda: "Other PSDA",
};

/** Pure: maps a raw bank `domain` + `skill` to its normalized subtopic label. */
export function normalizeSubtopic(domain: RawDomain, skill: string): string {
  const key = DOMAIN_KEY[domain];
  const s = skill.trim();
  for (const [re, label] of RULES[key]) {
    if (re.test(s)) return label;
  }
  return OTHER[key];
}
