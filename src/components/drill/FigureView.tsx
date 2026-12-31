import type { ReactNode } from "react";
import type { Figure } from "@/lib/drill/figure";

const W = 320;
const H = 220;
const ACCENT = "var(--accent)";

function Txt({ x, y, children, anchor = "middle" }: { x: number; y: number; children: ReactNode; anchor?: "start" | "middle" | "end" }) {
  return (
    <text x={x} y={y} textAnchor={anchor} fontSize="11" fill="currentColor">
      {children}
    </text>
  );
}
const Seg = ({ a, b, c = "currentColor", o = 1, w = 1 }: { a: [number, number]; b: [number, number]; c?: string; o?: number; w?: number }) => (
  <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={c} strokeOpacity={o} strokeWidth={w} />
);

/** Smallest "round" step that gives at most five ticks. */
const step = (max: number) => [1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000].find((s) => max / s <= 5) ?? Math.ceil(max / 5);

function Axes({ max, y }: { max: number; y: string }) {
  const s = step(max);
  const top = Math.ceil(max / s) * s;
  return (
    <>
      {Array.from({ length: top / s + 1 }, (_, i) => {
        const py = 180 - (i * s * 160) / top;
        return (
          <g key={i}>
            <Seg a={[40, py]} b={[310, py]} o={0.15} />
            <Txt x={34} y={py + 4} anchor="end">{i * s}</Txt>
          </g>
        );
      })}
      <Txt x={8} y={10} anchor="start">{y}</Txt>
    </>
  );
}
const topOf = (max: number) => Math.ceil(max / step(max)) * step(max);

function body(f: Exclude<Figure, { type: "table" }>): ReactNode {
  if (f.type === "bar") {
    const top = topOf(Math.max(...f.values));
    const bw = 270 / f.values.length;
    return (
      <>
        <Axes max={top} y={f.y} />
        {f.values.map((v, i) => (
          <g key={i}>
            <rect x={40 + i * bw + bw * 0.18} y={180 - (v * 160) / top} width={bw * 0.64} height={(v * 160) / top} fill={ACCENT} />
            <Txt x={40 + i * bw + bw / 2} y={196}>{f.labels[i]}</Txt>
          </g>
        ))}
      </>
    );
  }
  if (f.type === "scatter") {
    const xs = f.points.map((p) => p[0]);
    const xm = topOf(Math.max(...xs));
    const [m, b] = f.line;
    const top = topOf(Math.max(...f.points.map((p) => p[1]), b, m * xm + b));
    const P = (x: number, y: number): [number, number] => [40 + (x * 270) / xm, 180 - (y * 160) / top];
    return (
      <>
        <Axes max={top} y={f.y} />
        {Array.from({ length: xm / step(xm) + 1 }, (_, i) => (
          <Txt key={i} x={P(i * step(xm), 0)[0]} y={196}>{i * step(xm)}</Txt>
        ))}
        <Seg a={P(0, b)} b={P(xm, m * xm + b)} c={ACCENT} w={2} />
        {f.points.map(([x, y], i) => (
          <circle key={i} cx={P(x, y)[0]} cy={P(x, y)[1]} r="3.5" fill="currentColor" />
        ))}
        <Txt x={175} y={214}>{f.x}</Txt>
      </>
    );
  }
  if (f.type === "plane") {
    const P = (x: number, y: number): [number, number] => [160 + x * 10, 110 - y * 10];
    const ticks = Array.from({ length: 21 }, (_, i) => i - 10);
    const curve = (fn: (x: number) => number) =>
      Array.from({ length: 201 }, (_, i) => -10 + i / 10).map((x) => P(x, fn(x)).join(",")).join(" ");
    return (
      <>
        <clipPath id="plane-clip">
          <rect x="60" y="10" width="200" height="200" />
        </clipPath>
        {ticks.map((t) => (
          <g key={t}>
            <Seg a={P(t, -10)} b={P(t, 10)} o={t ? 0.12 : 0.8} />
            <Seg a={P(-10, t)} b={P(10, t)} o={t ? 0.12 : 0.8} />
          </g>
        ))}
        {[-5, 5].map((t) => (
          <g key={t}>
            <Txt x={P(t, 0)[0]} y={122}>{t}</Txt>
            <Txt x={154} y={P(0, t)[1] + 4} anchor="end">{t}</Txt>
          </g>
        ))}
        <Txt x={270} y={114}>x</Txt>
        <Txt x={160} y={8}>y</Txt>
        <g clipPath="url(#plane-clip)" fill="none" stroke={ACCENT} strokeWidth="2">
          {f.lines?.map(([m, b], i) => (
            <polyline key={i} points={curve((x) => m * x + b)} />
          ))}
          {f.parabola && <polyline points={curve((x) => f.parabola![0] * x * x + f.parabola![1] * x + f.parabola![2])} />}
        </g>
        {f.dots?.map(([x, y], i) => (
          <circle key={i} cx={P(x, y)[0]} cy={P(x, y)[1]} r="3.5" fill="currentColor" />
        ))}
      </>
    );
  }
  if (f.type === "triangle")
    return (
      <>
        <path d="M70 180H260V50Z" fill="none" stroke={ACCENT} strokeWidth="2" />
        <path d="M248 180v-12h12" fill="none" stroke="currentColor" />
        <Txt x={165} y={198}>{f.base}</Txt>
        <Txt x={268} y={119} anchor="start">{f.height}</Txt>
        <Txt x={155} y={105} anchor="end">{f.hyp}</Txt>
        {f.angle && <Txt x={112} y={173}>{f.angle}</Txt>}
      </>
    );
  const rad = (f.angle * Math.PI) / 180;
  const end: [number, number] = [160 + 85 * Math.cos(rad), 120 - 85 * Math.sin(rad)];
  return (
    <>
      <circle cx="160" cy="120" r="85" fill="none" stroke="currentColor" strokeOpacity="0.4" />
      <path d={`M160 120H245A85 85 0 ${f.angle > 180 ? 1 : 0} 0 ${end[0]} ${end[1]}Z`} fill={ACCENT} fillOpacity="0.25" stroke={ACCENT} strokeWidth="2" />
      <Txt x={205} y={134}>{f.radius}</Txt>
      <Txt x={160 + 34 * Math.cos(rad / 2)} y={124 - 34 * Math.sin(rad / 2)}>{f.angle}°</Txt>
    </>
  );
}

/** Everything is SVG (tables too), so a figure is valid inside a paragraph. */
export function FigureView({ figure }: { figure: Figure }) {
  if (figure.type === "table") {
    const all = [figure.head, ...figure.rows];
    const cw = W / figure.head.length;
    return (
      <svg viewBox={`0 0 ${W} ${all.length * 30 + 2}`} className="mx-auto my-3 block w-full max-w-md" role="img" aria-label={all.map((r) => r.join(", ")).join("; ")}>
        {all.map((r, i) =>
          r.map((cell, j) => (
            <g key={`${i}-${j}`}>
              <rect x={j * cw + 1} y={i * 30 + 1} width={cw} height={30} fill={i ? "none" : ACCENT} fillOpacity="0.18" stroke="currentColor" strokeOpacity="0.3" />
              <Txt x={j * cw + cw / 2} y={i * 30 + 20}>{cell}</Txt>
            </g>
          ))
        )}
      </svg>
    );
  }
  const label =
    figure.type === "bar" ? `Bar chart. ${figure.labels.map((l, i) => `${l}: ${figure.values[i]}`).join(", ")}` : `${figure.type} figure`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto my-3 block w-full max-w-md" role="img" aria-label={label}>
      {body(figure)}
    </svg>
  );
}
