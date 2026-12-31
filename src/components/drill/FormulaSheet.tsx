import { MathText } from "./MathText";

const ROWS: [string, string][] = [
  ["Circle", "$A=\\pi r^2$, $C=2\\pi r$"],
  ["Rectangle, triangle", "$A=lw$, $A=\\frac{1}{2}bh$"],
  ["Right triangle", "$c^2=a^2+b^2$"],
  ["30-60-90", "$x$, $x\\sqrt{3}$, $2x$"],
  ["45-45-90", "$s$, $s$, $s\\sqrt{2}$"],
  ["Box, cylinder", "$V=lwh$, $V=\\pi r^2h$"],
  ["Sphere, cone", "$V=\\frac{4}{3}\\pi r^3$, $V=\\frac{1}{3}\\pi r^2h$"],
  ["Pyramid", "$V=\\frac{1}{3}lwh$"],
  ["Full circle", "$360^\\circ = 2\\pi$ radians; triangle angles add to $180^\\circ$"],
];

/** Same facts as the reference panel on the digital SAT. */
export function FormulaSheet() {
  return (
    <details data-formulas className="rounded-lg border border-white/10 px-3.5 py-2 text-sm">
      <summary className="cursor-pointer font-mono text-xs text-zinc-500 focus-visible:outline focus-visible:outline-[var(--accent)]">
        formula sheet (i)
      </summary>
      <dl className="grid gap-x-4 gap-y-1 pt-2 text-zinc-300 sm:grid-cols-2">
        {ROWS.map(([name, math]) => (
          <div key={name}>
            <dt className="font-mono text-[11px] text-zinc-500">{name}</dt>
            <dd><MathText text={math} /></dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
