export interface Segment {
  math: boolean;
  display: boolean;
  value: string;
}

/** Index of the next `$` that is not written as `\$`, or -1. */
function nextDollar(s: string, from: number): number {
  for (let i = from; i < s.length; i++) {
    if (s[i] === "\\") i++;
    else if (s[i] === "$") return i;
  }
  return -1;
}

const plain = (s: string): string => s.replace(/\\([$%])/g, "$1");

/**
 * Splits text into plain and LaTeX segments. A `$` opens inline math only if the next
 * unescaped `$` follows a non-space and is not followed by a digit, so "$12 ... $7" stays money.
 */
export function splitMath(text: string): Segment[] {
  const out: Segment[] = [];
  let buf = "";
  const push = (value: string, display: boolean) => {
    if (buf) out.push({ math: false, display: false, value: plain(buf) });
    buf = "";
    out.push({ math: true, display, value });
  };
  let i = 0;
  while (i < text.length) {
    if (text[i] === "\\" && i + 1 < text.length) {
      buf += text.slice(i, i + 2);
      i += 2;
      continue;
    }
    if (text[i] === "$") {
      if (text[i + 1] === "$") {
        const end = text.indexOf("$$", i + 2);
        if (end > i + 2) {
          push(text.slice(i + 2, end), true);
          i = end + 2;
          continue;
        }
      } else if (text[i + 1] && !/\s/.test(text[i + 1])) {
        const end = nextDollar(text, i + 1);
        const body = end > 0 ? text.slice(i + 1, end) : "";
        if (body && !body.includes("\n") && !/\s$/.test(body) && !/\d/.test(text[end + 1] ?? "")) {
          push(body, false);
          i = end + 1;
          continue;
        }
      }
    }
    buf += text[i];
    i++;
  }
  if (buf) out.push({ math: false, display: false, value: plain(buf) });
  return out;
}
