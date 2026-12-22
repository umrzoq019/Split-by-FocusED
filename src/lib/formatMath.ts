const SUP_MAP: Record<string, string> = {
  "0": "⁰",
  "1": "¹",
  "2": "²",
  "3": "³",
  "4": "⁴",
  "5": "⁵",
  "6": "⁶",
  "7": "⁷",
  "8": "⁸",
  "9": "⁹",
  "+": "⁺",
  "-": "⁻",
  "=": "⁼",
  "(": "⁽",
  ")": "⁾",
  n: "ⁿ",
  a: "ᵃ",
  b: "ᵇ",
  c: "ᶜ",
  d: "ᵈ",
  k: "ᵏ",
  m: "ᵐ",
  p: "ᵖ",
  t: "ᵗ",
  x: "ˣ",
  y: "ʸ",
};

function toSup(s: string): string {
  return [...s].map((ch) => SUP_MAP[ch] ?? ch).join("");
}

/**
 * Formats plain-text SAT math strings into cleaner Unicode math typography.
 * Safe to run on both stems and answer choices.
 */
export function formatMath(input: string): string {
  if (!input) return "";
  let s = input;

  // Coordinate subscripts: (x1, y1), (x2, y2), x1 + x2, y1 + y2
  s = s.replace(/\(\s*([xyXY])1\s*,\s*([xyXY])1\s*\)/g, "($1₁, $2₁)").replace(/\(\s*([xyXY])2\s*,\s*([xyXY])2\s*\)/g, "($1₂, $2₂)");
  s = s.replace(/\bInthe\b/g, "In the");

  // Degree symbol normalization
  s = s.replace(/◦/g, "°");

  // Explicit caret exponents: 10^5, 2^n, x^(n+1), a^-2
  s = s.replace(/\^\(([^)]+)\)/g, (_, exp: string) => toSup(exp));
  s = s.replace(/\^(-?[0-9a-zA-Z]+)/g, (_, exp: string) => toSup(exp));

  // Common glued exponents from PDF extraction: (x - 1)2, 5x2, πr2h, cm3, m2
  s = s.replace(/\)\s*([234])(?![0-9])/g, (_, exp: string) => `)${toSup(exp)}`);
  s = s.replace(/([a-zA-Zπθ])([234])(?![0-9])/g, (_, base: string, exp: string) => `${base}${toSup(exp)}`);

  // Spaced binary minus sign → proper Unicode minus
  s = s.replace(/(\s)-(\s)/g, "$1−$2");

  return s;
}
