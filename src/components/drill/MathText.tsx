"use client";

import { Fragment, useMemo } from "react";
import katex from "katex";
import { splitMath } from "@/lib/drill/mathSplit";
import { splitFigure } from "@/lib/drill/figure";
import { FigureView } from "./FigureView";

/** Renders text with $...$ / $$...$$ LaTeX via KaTeX. */
export function MathText({ text }: { text: string }) {
  const { text: body, figure } = useMemo(() => splitFigure(text ?? ""), [text]);
  const parts = useMemo(() => splitMath(body), [body]);

  return (
    <>
      {figure && <FigureView figure={figure} />}
      {parts.map((part, i) => {
        if (!part.math) return <Fragment key={i}>{part.value}</Fragment>;
        const html = katex.renderToString(part.value, { displayMode: part.display, throwOnError: false, strict: false });
        // long expressions scroll inside their own box instead of widening the page
        const cls = part.display
          ? "my-2 block max-w-full overflow-x-auto"
          : part.value.length > 24
            ? "inline-block max-w-full overflow-x-auto overflow-y-hidden align-bottom"
            : "inline-block align-baseline";
        return <span key={i} className={cls} dangerouslySetInnerHTML={{ __html: html }} />;
      })}
    </>
  );
}
