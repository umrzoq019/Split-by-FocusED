"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { getSupabase } from "@/lib/supabase/client";

export function SiteHeader() {
  const pathname = usePathname();
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    const sb = getSupabase();
    if (!sb) return;
    let active = true;
    sb.auth.getSession().then(({ data }) => {
      if (active) setSignedIn(Boolean(data.session));
    });
    const { data: sub } = sb.auth.onAuthStateChange((_event, session) => {
      setSignedIn(Boolean(session));
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const navCls = (href: string) =>
    `font-mono text-xs transition-colors ${
      pathname === href ? "text-[var(--accent)]" : "text-zinc-500 hover:text-zinc-200"
    }`;

  return (
    <header className="flex items-center justify-between gap-3">
      <div className="flex items-baseline gap-2">
        <Link href="/" className="flex items-center gap-2 font-mono text-lg font-bold tracking-[0.14em]">
          <span className="inline-block h-2.5 w-2.5 rounded-[3px] bg-[var(--accent)]" />
          SPLIT
        </Link>
        <a
          href="https://focused-edu.vercel.app"
          target="_blank"
          rel="noreferrer"
          className="hidden font-mono text-xs font-medium text-zinc-500 transition-colors hover:text-[var(--accent)] sm:inline"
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
      </nav>
    </header>
  );
}
