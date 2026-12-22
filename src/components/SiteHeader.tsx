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
      <Link href="/" className="flex items-center gap-2 font-mono text-lg font-bold tracking-[0.14em]">
        <span className="inline-block h-2.5 w-2.5 rounded-[3px] bg-[var(--accent)]" />
        SPLIT <span className="hidden text-xs font-medium tracking-normal text-zinc-500 sm:inline">by FocusED</span>
      </Link>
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
