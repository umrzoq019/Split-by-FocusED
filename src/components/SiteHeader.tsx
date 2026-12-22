"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Palette } from "lucide-react";
import { getSupabase } from "@/lib/supabase/client";
import { SPLIT_THEMES, THEME_STORAGE_KEY, applyTheme } from "@/lib/themes";

export function SiteHeader() {
  const pathname = usePathname();
  const [signedIn, setSignedIn] = useState(false);
  const [open, setOpen] = useState(false);
  const [themeId, setThemeId] = useState("focused");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY) ?? "focused";
      setThemeId(saved);
      applyTheme(saved);
    } catch {
      applyTheme("focused");
    }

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
    setOpen(false);
  };

  const navCls = (href: string) =>
    `font-mono text-xs transition-colors ${
      pathname === href ? "text-[var(--accent)]" : "opacity-60 hover:opacity-100"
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
          onClick={() => setOpen((v) => !v)}
          aria-label="Change theme"
          className="flex items-center gap-1 font-mono text-xs opacity-60 transition-opacity hover:opacity-100"
        >
          <Palette className="h-3.5 w-3.5" />
        </button>
      </nav>

      {open && (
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
    </header>
  );
}
