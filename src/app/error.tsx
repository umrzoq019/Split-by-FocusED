"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-[60dvh] max-w-md flex-col items-center justify-center gap-4 px-4 font-mono text-sm">
      <p className="text-zinc-400">something broke on this page</p>
      <button type="button" onClick={reset} className="rounded-lg bg-[var(--accent)] px-4 py-2 font-semibold text-[var(--accent-fg)]">
        try again
      </button>
    </main>
  );
}
