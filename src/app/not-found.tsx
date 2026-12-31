import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[60dvh] max-w-md flex-col items-center justify-center gap-4 px-4 font-mono text-sm">
      <p className="text-zinc-400">404 · page not found</p>
      <Link href="/" className="rounded-lg bg-[var(--accent)] px-4 py-2 font-semibold text-[var(--accent-fg)]">
        back to drill
      </Link>
    </main>
  );
}
