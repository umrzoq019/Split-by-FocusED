"use client";

export interface StyledBadge {
  id: string;
  name: string;
  description: string;
  icon?: string | null;
  color?: string | null;
  bg_color?: string | null;
  text_color?: string | null;
  font_size?: number | null;
  font_family?: string | null;
  radius?: number | null;
}

const FONT_MAP: Record<string, string> = {
  mono: "ui-monospace, SFMono-Regular, Menlo, monospace",
  sans: "ui-sans-serif, system-ui, -apple-system, sans-serif",
  serif: "ui-serif, Georgia, Cambria, serif",
};

export function BadgePill({ badge }: { badge: StyledBadge }) {
  const bg = badge.bg_color || (badge.color ? `${badge.color}26` : "rgba(34,197,94,0.15)");
  const fg = badge.text_color || badge.color || "#22c55e";
  const fontSize = Math.min(18, Math.max(9, Number(badge.font_size ?? 11)));
  const fontFamily = FONT_MAP[badge.font_family ?? "mono"] ?? FONT_MAP.mono;
  const radius = Math.min(999, Math.max(0, Number(badge.radius ?? 999)));

  return (
    <span className="group relative inline-flex shrink-0 items-center">
      <span
        tabIndex={0}
        className="inline-flex cursor-default items-center gap-1 whitespace-nowrap px-2 py-0.5 font-medium leading-tight outline-none transition-transform group-hover:scale-105"
        style={{
          backgroundColor: bg,
          color: fg,
          fontSize: `${fontSize}px`,
          fontFamily,
          borderRadius: `${radius}px`,
          border: `1px solid ${fg}55`,
        }}
      >
        {badge.icon ? <span>{badge.icon}</span> : null}
        <span>{badge.name}</span>
      </span>

      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 hidden w-48 -translate-x-1/2 rounded-lg border border-white/15 bg-zinc-950/95 p-2.5 text-left font-mono text-[11px] text-zinc-100 shadow-2xl group-hover:block group-focus-within:block"
      >
        <span className="flex items-center gap-1.5 font-semibold" style={{ color: fg }}>
          {badge.icon ? <span>{badge.icon}</span> : null}
          <span>{badge.name}</span>
        </span>
        {badge.description ? (
          <span className="mt-1 block text-[10px] leading-snug text-zinc-400">
            {badge.description}
          </span>
        ) : (
          <span className="mt-1 block text-[10px] text-zinc-500">Split badge</span>
        )}
      </span>
    </span>
  );
}
