"use client";

import { Fragment, useMemo } from "react";
import katex from "katex";

/**
 * Renders text containing $...$ (inline LaTeX) or $$...$$ (display LaTeX) via KaTeX.
 * Plain text without $ delimiters renders normally.
 */
export function MathText({ text }: { text: string }) {
  const parts = useMemo(() => {
    if (!text) return [];
    return text.split(/(\$\$[\s\S]+?\$\$|\$[^$\n]+\$)/g);
  }, [text]);

  return (
    <>
      {parts.map((part, i) => {
        if (!part) return null;

        const isDisplay = part.startsWith("$$") && part.endsWith("$$") && part.length > 4;
        const isInline = !isDisplay && part.startsWith("$") && part.endsWith("$") && part.length > 2;

        if (isDisplay || isInline) {
          const expr = isDisplay ? part.slice(2, -2) : part.slice(1, -1);
          const html = katex.renderToString(expr, {
            displayMode: isDisplay,
            throwOnError: false,
            strict: false,
          });
          return (
            <span
              key={i}
              className={isDisplay ? "my-2 block overflow-x-auto" : "inline-block align-baseline"}
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }

        return <Fragment key={i}>{part}</Fragment>;
      })}
    </>
  );
}
