import Link from "next/link";

export function SiteFooter() {
  const linkCls = "transition-colors hover:text-[var(--accent)] hover:opacity-100";

  return (
    <footer className="mx-auto mt-14 flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 border-t border-white/10 px-4 py-6 font-mono text-[11px] opacity-55">
      <div className="flex flex-wrap items-center gap-4">
        <span>© {new Date().getFullYear()} FocusED. All rights reserved.</span>
        <Link href="/about" className={linkCls}>
          about
        </Link>
        <Link href="/terms" className={linkCls}>
          terms
        </Link>
        <Link href="/privacy" className={linkCls}>
          privacy
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <a
          href="https://focused-edu.vercel.app/mock-exams/sat"
          target="_blank"
          rel="noreferrer"
          className={linkCls}
        >
          SAT modules
        </a>
        <a
          href="https://github.com/umrzoq019/Split-by-FocusED"
          target="_blank"
          rel="noreferrer"
          className={linkCls}
        >
          github
        </a>
        <a href="mailto:umrzoqprimqulov48@gmail.com" className={linkCls}>
          email
        </a>
        <a
          href="https://t.me/venerable19"
          target="_blank"
          rel="noreferrer"
          className={linkCls}
        >
          telegram
        </a>
        <a
          href="https://www.instagram.com/focused.019/"
          target="_blank"
          rel="noreferrer"
          className={linkCls}
        >
          instagram
        </a>
      </div>
    </footer>
  );
}
