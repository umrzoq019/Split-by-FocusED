export interface SplitTheme {
  id: string;
  name: string;
  bg: string;
  surface: string;
  text: string;
  muted: string;
  accent: string;
  accentText: string;
}

export const SPLIT_THEMES: SplitTheme[] = [
  { id: "focused", name: "FocusED", bg: "#09090b", surface: "#141418", text: "#f4f4f5", muted: "#71717a", accent: "#22c55e", accentText: "#052e16" },
  { id: "serika", name: "Serika Dark", bg: "#323437", surface: "#2c2e31", text: "#d1d0c5", muted: "#646669", accent: "#e2b714", accentText: "#1f1e18" },
  { id: "vscode", name: "VSCode", bg: "#1e1e1e", surface: "#252526", text: "#d4d4d4", muted: "#6e7681", accent: "#007acc", accentText: "#ffffff" },
  { id: "carbon", name: "Carbon", bg: "#313131", surface: "#262626", text: "#f5e6c8", muted: "#7c7c7c", accent: "#f66e0d", accentText: "#1a110a" },
  { id: "nord", name: "Nord", bg: "#2e3440", surface: "#3b4252", text: "#eceff4", muted: "#7b88a1", accent: "#88c0d0", accentText: "#1e2430" },
  { id: "paper", name: "Paper", bg: "#f5f2eb", surface: "#ebe6dc", text: "#1c1917", muted: "#78716c", accent: "#d97706", accentText: "#ffffff" },
];

export const THEME_STORAGE_KEY = "split_theme_v1";

export function applyTheme(id: string): SplitTheme {
  const theme = SPLIT_THEMES.find((t) => t.id === id) ?? SPLIT_THEMES[0];
  const root = document.documentElement;
  root.style.setProperty("--bg", theme.bg);
  root.style.setProperty("--surface", theme.surface);
  root.style.setProperty("--fg", theme.text);
  root.style.setProperty("--muted", theme.muted);
  root.style.setProperty("--accent", theme.accent);
  root.style.setProperty("--accent-fg", theme.accentText);
  root.dataset.theme = theme.id;
  document.body.style.backgroundColor = theme.bg;
  document.body.style.color = theme.text;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme.id);
  } catch {
    // ignore storage errors
  }
  return theme;
}
