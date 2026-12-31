export type SplitThemeScheme = "dark" | "light";

export interface SplitTheme {
  id: string;
  name: string;
  /** Light themes flip the neutral utilities (zinc text, white borders, black inputs) in globals.css. */
  scheme: SplitThemeScheme;
  bg: string;
  surface: string;
  text: string;
  muted: string;
  accent: string;
  accentText: string;
}

export const SPLIT_THEMES: SplitTheme[] = [
  // Split's own palettes.
  { id: "focused", name: "FocusED", scheme: "dark", bg: "#09090b", surface: "#141418", text: "#f4f4f5", muted: "#71717a", accent: "#22c55e", accentText: "#052e16" },
  { id: "serika", name: "Serika Dark", scheme: "dark", bg: "#323437", surface: "#2c2e31", text: "#d1d0c5", muted: "#646669", accent: "#e2b714", accentText: "#1f1e18" },
  { id: "vscode", name: "VSCode", scheme: "dark", bg: "#1e1e1e", surface: "#252526", text: "#d4d4d4", muted: "#6e7681", accent: "#007acc", accentText: "#ffffff" },
  { id: "carbon", name: "Carbon", scheme: "dark", bg: "#313131", surface: "#262626", text: "#f5e6c8", muted: "#7c7c7c", accent: "#f66e0d", accentText: "#1a110a" },
  { id: "nord", name: "Nord", scheme: "dark", bg: "#2e3440", surface: "#3b4252", text: "#eceff4", muted: "#7b88a1", accent: "#88c0d0", accentText: "#1e2430" },
  { id: "paper", name: "Paper", scheme: "light", bg: "#f5f2eb", surface: "#ebe6dc", text: "#1c1917", muted: "#78716c", accent: "#d97706", accentText: "#1a110a" },
  // FocusED platform palettes, mirrored from focused/app/theme-tokens.css so both apps share the same looks.
  { id: "focused-light", name: "FocusED Light", scheme: "light", bg: "#f4f5fb", surface: "#ffffff", text: "#121640", muted: "#4f5580", accent: "#2b36d1", accentText: "#ffffff" },
  { id: "focused-dark", name: "FocusED Dark", scheme: "dark", bg: "#0a0c26", surface: "#151a45", text: "#eef0ff", muted: "#a3a9d6", accent: "#a7aeff", accentText: "#0b0e33" },
  { id: "focused-blue", name: "FocusED Blue", scheme: "dark", bg: "#091629", surface: "#132643", text: "#eef0ff", muted: "#a3a9d6", accent: "#a7aeff", accentText: "#0b0e33" },
  { id: "focused-purple", name: "FocusED Purple", scheme: "dark", bg: "#1a142c", surface: "#2b2140", text: "#f6f0ff", muted: "#b7a8ce", accent: "#c9b1ff", accentText: "#1f1237" },
  { id: "focused-ink", name: "FocusED Ink", scheme: "light", bg: "#f4f4f4", surface: "#ffffff", text: "#000000", muted: "#333333", accent: "#000000", accentText: "#ffffff" },
];

export const THEME_STORAGE_KEY = "split_theme_v1";

export function findTheme(id: string): SplitTheme {
  return SPLIT_THEMES.find((t) => t.id === id) ?? SPLIT_THEMES[0];
}

export function applyTheme(id: string): SplitTheme {
  const theme = findTheme(id);
  const root = document.documentElement;
  root.style.setProperty("--bg", theme.bg);
  root.style.setProperty("--surface", theme.surface);
  root.style.setProperty("--fg", theme.text);
  root.style.setProperty("--muted", theme.muted);
  root.style.setProperty("--accent", theme.accent);
  root.style.setProperty("--accent-fg", theme.accentText);
  root.dataset.theme = theme.id;
  root.dataset.scheme = theme.scheme;
  root.style.colorScheme = theme.scheme;
  document.body.style.backgroundColor = theme.bg;
  document.body.style.color = theme.text;
  const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (themeColor) themeColor.content = theme.bg;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme.id);
  } catch {
    // ignore storage errors
  }
  return theme;
}
