"use client";

import { Fragment } from "react";
import { formatMath } from "@/lib/formatMath";

/**
 * Renders plain-text math with real CSS overlines for radicals (√x, √(3x+8))
 * and clean stacked vertical fractions for simple numeric ratios (e.g. 8/27, -1/3).
 */
export function MathText({ text }: { text: string }) {
  const s = formatMath(text);
  // Tokenize: √(...), √token, or simple numeric fraction a/b
  const re = /(√\([^)]+\)|√[0-9a-zA-Z²³⁴⁺⁻ⁿ]+|\b\d{1,4}\/\d{1,4}\b)/g;
  const parts = s.split(re);

  return (
    <>
      {parts.map((part, i) => {
        if (!part) return null;

        if (part.startsWith("√")) {
          const inner = part.slice(1).replace(/^\((.*)\)$/, "$1");
          return (
            <span key={i} className="inline-flex items-baseline whitespace-nowrap align-baseline">
              <span aria-hidden className="mr-[0.5px] leading-none">
                √
              </span>
              <span className="border-t border-current px-[1.5px] leading-[1.08]">{inner}</span>
            </span>
          );
        }

        const frac = part.match(/^(\d{1,4})\/(\d{1,4})$/);
        if (frac) {
          return (
            <span
              key={i}
              className="mx-[2px] inline-flex flex-col items-center justify-center align-middle leading-none text-[0.78em]"
            >
              <span className="border-b border-current px-[2px] pb-[1px]">{frac[1]}</span>
              <span className="px-[2px] pt-[1px]">{frac[2]}</span>
            </span>
          );
        }

        return <Fragment key={i}>{part}</Fragment>;
      })}
    </>
  );
}
