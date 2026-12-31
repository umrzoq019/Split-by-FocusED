/** A stem may end with [[fig:{json}]]; the figure is drawn in code, so no image files. */
export type Figure =
  | { type: "bar"; labels: string[]; values: number[]; y: string }
  | { type: "scatter"; points: [number, number][]; line: [number, number]; x: string; y: string }
  | { type: "plane"; lines?: [number, number][]; parabola?: [number, number, number]; dots?: [number, number][] }
  | { type: "triangle"; base: string; height: string; hyp: string; angle?: string }
  | { type: "sector"; angle: number; radius: string }
  | { type: "table"; head: string[]; rows: (string | number)[][] };

const MARK = /\[\[fig:(\{.*?\})\]\]/;
const nums = (a: unknown, n?: number) => Array.isArray(a) && a.every((v) => Number.isFinite(v)) && (n === undefined || a.length === n);
const pairs = (a: unknown) => Array.isArray(a) && a.every((p) => nums(p, 2));

function valid(f: Record<string, unknown>): boolean {
  switch (f.type) {
    case "bar":
      return Array.isArray(f.labels) && nums(f.values, f.labels.length) && (f.values as number[]).every((v) => v >= 0);
    case "scatter":
      return pairs(f.points) && nums(f.line, 2);
    case "plane":
      return (f.lines === undefined || pairs(f.lines)) && (f.parabola === undefined || nums(f.parabola, 3)) && (f.dots === undefined || pairs(f.dots));
    case "triangle":
      return [f.base, f.height, f.hyp].every((v) => typeof v === "string");
    case "sector":
      return Number.isFinite(f.angle) && typeof f.radius === "string";
    case "table":
      return Array.isArray(f.head) && Array.isArray(f.rows) && f.rows.every((r) => Array.isArray(r) && r.length === (f.head as unknown[]).length);
    default:
      return false;
  }
}

export function splitFigure(stem: string): { text: string; figure: Figure | null; error: boolean } {
  const m = stem.match(MARK);
  if (!m) return { text: stem, figure: null, error: stem.includes("[[fig:") };
  const text = stem.replace(MARK, "").trim();
  try {
    const f = JSON.parse(m[1]) as Record<string, unknown>;
    if (valid(f)) return { text, figure: f as unknown as Figure, error: false };
  } catch {}
  return { text, figure: null, error: true };
}
