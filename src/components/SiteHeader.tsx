"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Palette, Settings } from "lucide-react";
import { getSupabase } from "@/lib/supabase/client";
import { SPLIT_THEMES, THEME_STORAGE_KEY, applyTheme } from "@/lib/themes";
import { DEFAULT_SHORTCUTS, loadShortcuts, saveShortcuts, type SplitShortcuts } from "@/lib/drill/shortcuts";

export function SiteHeader() {
  const pathname = usePathname();
  const [signedIn, setSignedIn] = useState(false);
  const [menu, setMenu] = useState<"none" | "theme" | "settings">("none");
  const [themeId, setThemeId] = useState("focused");
  const [sc, setSc] = useState<SplitShortcuts>(DEFAULT_SHORTCUTS);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY) ?? "focused";
      setThemeId(saved);
      applyTheme(saved);
    } catch {
      applyTheme("focused");
    }
    setSc(loadShortcuts());

    const sb = getSupabase();
    if (!sb) return;
    let active = true;
    sb.auth.getSession().then(({ data }) => {
      if (active) setSignedIn(Boolean(data.session));
    });
    const { data: sub } = sb.auth.onAuthStateChange((_e, session) => {
      setSignedIn(Boolean(session));
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const pickTheme = (id: string) => {
    setThemeId(id);
    applyTheme(id);
    setMenu("none");
  };

  const updateSc = (patch: Partial<SplitShortcuts>) => {
    const next = { ...sc, ...patch };
    setSc(next);
    saveShortcuts(next);
  };

  const navCls = (href: string) =>
    `font-mono text-xs transition-colors ${
      pathname === href ? "text-[var(--accent)]" : "opacity-60 hover:opacity-100"
    }`;

  const pillCls = (active: boolean) =>
    `rounded px-2 py-0.5 font-mono text-[11px] transition-colors ${
      active ? "bg-[var(--accent)] font-semibold text-black" : "bg-white/[0.06] opacity-70 hover:opacity-100"
    }`;

  return (
    <header className="relative flex items-center justify-between gap-3">
      <div className="flex items-baseline gap-2">
        <Link href="/" className="flex items-center gap-2 font-mono text-lg font-bold tracking-[0.14em]">
          <span className="inline-block h-2.5 w-2.5 rounded-[3px] bg-[var(--accent)]" />
          SPLIT
        </Link>
        <a
          href="https://focused-edu.vercel.app"
          target="_blank"
          rel="noreferrer"
          className="hidden font-mono text-xs font-medium opacity-50 transition-colors hover:text-[var(--accent)] hover:opacity-100 sm:inline"
        >
          by FocusED ↗
        </a>
      </div>

      <nav className="flex items-center gap-4">
        <Link href="/leaderboard" className={navCls("/leaderboard")}>
          leaderboard
        </Link>
        <Link href={signedIn ? "/profile" : "/login"} className={navCls(signedIn ? "/profile" : "/login")}>
          {signedIn ? "profile" : "sign in"}
        </Link>
        <button
          type="button"
          onClick={() => setMenu((m) => (m === "settings" ? "none" : "settings"))}
          aria-label="Keybindings and settings"
          className={`flex items-center transition-opacity ${menu === "settings" ? "text-[var(--accent)] opacity-100" : "opacity-60 hover:opacity-100"}`}
        >
          <Settings className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setMenu((m) => (m === "theme" ? "none" : "theme"))}
          aria-label="Change theme"
          className={`flex items-center transition-opacity ${menu === "theme" ? "text-[var(--accent)] opacity-100" : "opacity-60 hover:opacity-100"}`}
        >
          <Palette className="h-3.5 w-3.5" />
        </button>
      </nav>

      {menu === "theme" && (
        <div
          className="absolute right-0 top-9 z-50 w-44 rounded-xl border border-white/10 p-1.5 shadow-xl"
          style={{ backgroundColor: "var(--surface, #141418)" }}
        >
          {SPLIT_THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => pickTheme(t.id)}
              className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 font-mono text-xs transition-colors hover:bg-white/10"
            >
              <span className={themeId === t.id ? "text-[var(--accent)] font-semibold" : ""}>{t.name}</span>
              <span className="flex gap-1">
                <span className="h-2.5 w-2.5 rounded-full border border-white/20" style={{ backgroundColor: t.bg }} />
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: t.accent }} />
              </span>
            </button>
          ))}
        </div>
      )}

      {menu === "settings" && (
        <div
          className="absolute right-0 top-9 z-50 w-64 space-y-3 rounded-xl border border-white/10 p-3 shadow-xl font-mono text-xs"
          style={{ backgroundColor: "var(--surface, #141418)" }}
        >
          <div className="space-y-1.5">
            <div className="text-[10px] uppercase tracking-widest opacity-50">restart key</div>
            <div className="flex flex-wrap gap-1">
              {(["r", "tab", "alt+r", "off"] as const).map((k) => (
                <button key={k} type="button" onClick={() => updateSc({ restart: k })} className={pillCls(sc.restart === k)}>
                  {k}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[10px] uppercase tracking-widest opacity-50">skip key</div>
            <div className="flex flex-wrap gap-1">
              {(["s", "n", "ArrowRight"] as const).map((k) => (
                <button key={k} type="button" onClick={() => updateSc({ skip: k })} className={pillCls(sc.skip === k)}>
                  {k === "ArrowRight" ? "→" : k}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[10px] uppercase tracking-widest opacity-50">flag key</div>
            <div className="flex flex-wrap gap-1">
              {(["f", "b", "g"] as const).map((k) => (
                <button key={k} type="button" onClick={() => updateSc({ flag: k })} className={pillCls(sc.flag === k)}>
                  {k}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-white/10 pt-2">
            <span className="opacity-75">auto-next (650ms)</span>
            <button type="button" onClick={() => updateSc({ autoAdvance: !sc.autoAdvance })} className={pillCls(sc.autoAdvance)}>
              {sc.autoAdvance ? "on" : "off"}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
