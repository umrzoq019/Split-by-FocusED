import type { DomainKey, DrillConfig, DrillDifficulty, DrillFormat, DrillMode } from "@/types/drill";
import { SUBTOPICS } from "@/lib/normalizeSubtopic";

export const TIME_PRESETS = [60, 180, 300, 600, 900, 2100];
export const Q_PRESETS = [5, 10, 15, 22, 25, 30, 50];
export const DEFAULT_CONFIG: DrillConfig = {
  mode: "questions",
  limit: 10,
  difficulty: "medium-hard",
  domain: "all",
  subtopic: "all",
  format: "all",
  diagrams: false,
};

const KEY = "split_drill_cfg_v1";
const MODES: DrillMode[] = ["time", "questions", "zen", "retry"];
const DIFFS: DrillDifficulty[] = ["all", "easy-peasy", "medium-hard", "stressing"];
const FORMATS: DrillFormat[] = ["all", "mcq", "spr"];
const DOMAINS: (DomainKey | "all")[] = ["all", "algebra", "advanced", "geometry", "psda"];

export function sanitize(p: Partial<DrillConfig>): DrillConfig {
  const c = { ...DEFAULT_CONFIG, ...p };
  if (!MODES.includes(c.mode)) c.mode = DEFAULT_CONFIG.mode;
  if (!DIFFS.includes(c.difficulty)) c.difficulty = DEFAULT_CONFIG.difficulty;
  if (!FORMATS.includes(c.format)) c.format = "all";
  if (!DOMAINS.includes(c.domain)) c.domain = "all";
  c.limit = Number.isFinite(c.limit) && c.limit > 0 ? Math.min(Math.round(c.limit), c.mode === "time" ? 7200 : 500) : DEFAULT_CONFIG.limit;
  if (c.domain === "all" || (c.subtopic !== "all" && !SUBTOPICS[c.domain].includes(c.subtopic))) c.subtopic = "all";
  c.diagrams = Boolean(c.diagrams);
  return c;
}

export function loadConfig(): DrillConfig {
  let base: Partial<DrillConfig> = {};
  try {
    base = JSON.parse(localStorage.getItem(KEY) ?? "{}");
  } catch {}
  const u = new URLSearchParams(window.location.search);
  const num = (k: string) => (u.has(k) ? Number(u.get(k)) : undefined);
  const q: Partial<DrillConfig> = {
    ...(u.get("mode") && { mode: u.get("mode") as DrillMode }),
    ...(num("limit") !== undefined && { limit: num("limit") }),
    ...(u.get("diff") && { difficulty: u.get("diff") as DrillDifficulty }),
    ...(u.get("domain") && { domain: u.get("domain") as DomainKey }),
    ...(u.get("sub") && { subtopic: u.get("sub") as string }),
    ...(u.get("format") && { format: u.get("format") as DrillFormat }),
    ...(u.get("diagrams") && { diagrams: u.get("diagrams") === "1" }),
  };
  return sanitize({ ...base, ...q });
}

export function saveConfig(c: DrillConfig): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(c));
    const u = new URLSearchParams({ mode: c.mode, limit: String(c.limit), diff: c.difficulty, domain: c.domain });
    if (c.subtopic !== "all") u.set("sub", c.subtopic);
    if (c.format !== "all") u.set("format", c.format);
    if (c.diagrams) u.set("diagrams", "1");
    window.history.replaceState(null, "", `?${u.toString()}`);
  } catch {}
}

export function pbKey(c: DrillConfig): string {
  return `${c.mode}|${c.limit}|${c.difficulty}|${c.domain}`;
}

export function fmtLimit(c: DrillConfig): string {
  if (c.mode === "time") return c.limit % 60 === 0 ? `${c.limit / 60}m` : `${c.limit}s`;
  return String(c.limit);
}
