"use client";

import { claimPendingRun } from "@/lib/drill/history";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Palette, Settings, X } from "lucide-react";
import { getSupabase } from "@/lib/supabase/client";
import { SPLIT_THEMES, THEME_STORAGE_KEY, applyTheme } from "@/lib/themes";
import { DEFAULT_SHORTCUTS, loadShortcuts, saveShortcuts, type SplitShortcuts } from "@/lib/drill/shortcuts";

interface NoticeItem {
  id: string;
  title: string;
  body: string;
  tone: "info" | "warn" | "success";
}

const DISMISSED_KEY = "split_dismissed_notices_v1";

function readDismissed(): Set<string> {
  try {
    const raw = localStorage.getItem(DISMISSED_KEY);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

export function SiteHeader() {
  const pathname = usePathname();
  const [signedIn, setSignedIn] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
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
    setDismissed(readDismissed());

    const sb = getSupabase();
    if (!sb) return;
    let active = true;

    const syncAdmin = async (userId: string | undefined) => {
      if (!userId) {
        if (active) setIsAdmin(false);
        return;
      }
      const { data } = await sb
        .from("split_profiles")
        .select("is_admin")
        .eq("id", userId)
        .single();
      if (active) setIsAdmin(Boolean(data?.is_admin));
    };

    sb.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSignedIn(Boolean(data.session));
      void syncAdmin(data.session?.user?.id);
    });

    sb.from("split_notices")
      .select("id,title,body,tone")
      .eq("active", true)
      .order("created_at", { ascending: false })
      .limit(3)
      .then(({ data }) => {
        if (active && Array.isArray(data)) setNotices(data as NoticeItem[]);
      });

    const { data: sub } = sb.auth.onAuthStateChange((_e, session) => {
      // deferred: supabase calls must not run inside the auth callback
      if (session?.user) {
        const u = session.user;
        setTimeout(() => void claimPendingRun(u), 0);
      }
      setSignedIn(Boolean(session));
      void syncAdmin(session?.user?.id);
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const dismissNotice = (id: string) => {
    const next = new Set(dismissed);
    next.add(id);
    setDismissed(next);
    try {
      localStorage.setItem(DISMISSED_KEY, JSON.stringify([...next]));
    } catch {
      // ignore storage errors
    }
  };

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
      active ? "bg-[var(--accent)] font-semibold text-[var(--accent-fg)]" : "bg-white/[0.06] opacity-70 hover:opacity-100"
    }`;

  const visibleNotices = notices.filter((n) => !dismissed.has(n.id));

  const toneCls = (tone: NoticeItem["tone"]) => {
    if (tone === "warn") return "border-amber-400/30 bg-amber-500/10 text-amber-200";
    if (tone === "success") return "border-emerald-400/30 bg-emerald-500/10 text-emerald-200";
    return "border-sky-400/30 bg-sky-500/10 text-sky-200";
  };

  return (
    <>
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
          {isAdmin && (
            <Link href="/admin" className={navCls("/admin")}>
              admin
            </Link>
          )}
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
            className="absolute right-0 top-9 z-50 max-h-[70vh] w-52 overflow-y-auto rounded-xl border border-white/10 p-1.5 shadow-xl"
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

      {visibleNotices.length > 0 && (
        <div className="mt-3 space-y-2">
          {visibleNotices.map((n) => (
            <div
              key={n.id}
              className={`flex items-start justify-between gap-3 rounded-lg border px-3 py-2 font-mono text-xs ${toneCls(n.tone)}`}
            >
              <div>
                <span className="font-semibold">{n.title}</span>
                {n.body ? <span className="opacity-85"> — {n.body}</span> : null}
              </div>
              <button
                type="button"
                aria-label="Dismiss notice"
                onClick={() => dismissNotice(n.id)}
                className="opacity-60 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
