export interface SplitShortcuts {
  restart: "r" | "tab" | "alt+r" | "off";
  skip: "s" | "n" | "ArrowRight";
  flag: "f" | "b" | "g";
  autoAdvance: boolean;
}

export const DEFAULT_SHORTCUTS: SplitShortcuts = {
  restart: "r",
  skip: "s",
  flag: "f",
  autoAdvance: false,
};

const KEY = "split_shortcuts_v1";
const EVT = "split:shortcuts";

export function loadShortcuts(): SplitShortcuts {
  if (typeof window === "undefined") return DEFAULT_SHORTCUTS;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_SHORTCUTS;
    const p = JSON.parse(raw) as Partial<SplitShortcuts>;
    return {
      restart: p.restart === "r" || p.restart === "tab" || p.restart === "alt+r" || p.restart === "off" ? p.restart : "r",
      skip: p.skip === "s" || p.skip === "n" || p.skip === "ArrowRight" ? p.skip : "s",
      flag: p.flag === "f" || p.flag === "b" || p.flag === "g" ? p.flag : "f",
      autoAdvance: Boolean(p.autoAdvance),
    };
  } catch {
    return DEFAULT_SHORTCUTS;
  }
}

export function saveShortcuts(next: SplitShortcuts): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(EVT, { detail: next }));
  } catch {
    // ignore storage errors
  }
}

export function onShortcutsChange(cb: (s: SplitShortcuts) => void): () => void {
  const h = (e: Event) => cb((e as CustomEvent<SplitShortcuts>).detail);
  window.addEventListener(EVT, h);
  return () => window.removeEventListener(EVT, h);
}

export function labelForKey(k: string): string {
  return k === "ArrowRight" ? "→" : k;
}
