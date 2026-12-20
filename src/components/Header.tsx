"use client";

import { Trophy, Volume2, VolumeX } from "lucide-react";
import type { GameMode } from "@/types/split";
import { formatTime } from "@/lib/format";

interface HeaderProps {
  mode: GameMode;
  personalBestMs: number | null;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onGoLobby: () => void;
  inRun: boolean;
  accent: string;
}

export function Header({
  mode,
  personalBestMs,
  soundEnabled,
  onToggleSound,
  onGoLobby,
  inRun,
  accent,
}: HeaderProps) {
  return (
    <header className="flex w-full items-center justify-between gap-3 py-4 sm:py-4.5">
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onGoLobby}
          className="group flex items-center gap-2 rounded-md text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
          aria-label="Return to Split lobby"
        >
          <span
            className="inline-block h-2.5 w-2.5 rounded-[3px] transition-transform duration-150 group-hover:scale-110"
            style={{ backgroundColor: accent }}
            aria-hidden="true"
          />
          <span className="font-mono text-lg font-bold tracking-[0.14em] text-zinc-50 sm:text-xl">
            SPLIT
          </span>
        </button>

        <a
          href="https://focused-edu.vercel.app"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[11px] font-medium tracking-wide text-zinc-400 transition-colors hover:border-white/20 hover:bg-white/[0.08] hover:text-zinc-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
        >
          by FocusED
        </a>
      </div>

      <div className="flex items-center gap-2">
        {!inRun && (
          <div
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono text-[11px] text-zinc-400 tabular-nums sm:px-3 sm:text-xs"
            title={`Personal best for ${mode === "daily" ? "Daily 5" : "Sprint 10"}`}
          >
            <Trophy
              className="h-3.5 w-3.5 shrink-0"
              style={{ color: personalBestMs !== null ? accent : "#52525b" }}
              aria-hidden="true"
            />
            <span className="hidden text-zinc-500 sm:inline">PB</span>
            <span className={personalBestMs !== null ? "text-zinc-100" : "text-zinc-500"}>
              {personalBestMs !== null ? formatTime(personalBestMs) : "--:--.--"}
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={onToggleSound}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-zinc-400 transition-colors hover:border-white/20 hover:bg-white/[0.07] hover:text-zinc-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30 sm:h-8.5 sm:w-8.5"
          aria-label={soundEnabled ? "Mute sound effects" : "Enable sound effects"}
          aria-pressed={soundEnabled}
          title={soundEnabled ? "Sound on" : "Sound off"}
        >
          {soundEnabled ? (
            <Volume2 className="h-4 w-4" style={{ color: accent }} />
          ) : (
            <VolumeX className="h-4 w-4" />
          )}
        </button>
      </div>
    </header>
  );
}
