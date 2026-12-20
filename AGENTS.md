# AGENTS.md — Split (`by FocusED`)

Minimalist, zero-login, Monkeytype-style timed speed-run web app for exam drills (Next.js App Router, TypeScript, Tailwind CSS). 100% client-side with static JSON question banks and `localStorage` persistence.

## Architecture

```text
src/
├── app/
│   ├── globals.css          # Dark design system, dot-grid backdrop, animations
│   ├── icon.svg             # Minimalist SVG favicon
│   ├── layout.tsx           # Metadata, dark themeColor viewport, system font stacks
│   └── page.tsx             # Entry route rendering <SplitApp />
├── components/
│   ├── SplitApp.tsx         # State orchestrator, RAF timer, keyboard shortcuts
│   ├── Header.tsx           # Brand mark, by FocusED link, PB badge, sound toggle
│   ├── LobbyView.tsx        # Track selector, Sprint 10 / Daily 5 modes, Start Run CTA
│   ├── ActiveRunView.tsx    # Focus question layout, live clock, +penalty flash & review
│   └── ResultView.tsx       # Screenshot-ready card, PNG download, copy text, Review Mistakes
├── data/
│   └── tracks/
│       ├── index.ts         # Track registry (`TRACKS`, `getTrackById`)
│       ├── coming-soon.ts   # Placeholder metadata for upcoming subjects
│       └── sat-math.json    # 15 original Digital SAT Math questions
├── lib/
│   ├── audio.ts             # Subtle Web Audio API synthesizer (off by default)
│   ├── format.ts            # MM:SS.cc timer, split formatter, UTC dates, challenge text
│   ├── seed.ts              # Mulberry32 deterministic Daily 5 seed & Sprint 10 shuffle
│   ├── share-card.ts        # HTML5 Canvas 1080×1080 PNG card exporter
│   └── storage.ts           # Safe `localStorage` wrapper (`split_focused_v1`)
└── types/
    └── split.ts             # Track, Question, SplitResult, RunRecord, SplitStore types
```

## Constraints

- **100% client-side:** Do not add auth, databases, paid APIs, external CMS, Redux, or heavy UI component libraries.
- **Hydration safety:** Read `localStorage` and compute UTC dates (`getUtcDateString()`) only inside `useEffect` after mount.
- **Zero broken fonts:** Keep system sans/mono stacks in `globals.css` rather than fragile build-time Google Font fetches.
- **Invariants:** `finalTimeMs === rawTimeMs + penaltyCount * track.penaltySeconds * 1000`. Timer pauses during wrong-answer explanation review so players learn without being double-penalized.

## Exact Track JSON Schema

Every track file under `src/data/tracks/<slug>.json` must conform to this structure:

```json
{
  "id": "sat-math",
  "title": "SAT Math",
  "subtitle": "Digital SAT · Hard & Fast",
  "accent": "#22c55e",
  "penaltySeconds": 10,
  "questions": [
    {
      "id": "sm-01",
      "prompt": "If 3x - 2y = 14 and x + 4y = 0, what is the value of x + y?",
      "options": ["2", "3", "4", "6"],
      "answerIndex": 1,
      "topic": "Systems",
      "difficulty": "medium",
      "explanation": "From x = -4y, substitute into 3(-4y) - 2y = 14 -> -14y = 14 -> y = -1, x = 4, so x + y = 3."
    }
  ]
}
```

Field notes:
- `id`: unique kebab-case slug (also used as the `localStorage` stats key and daily seed prefix).
- `accent`: hex color string (drives `--accent` CSS var and PNG share card glow/bars).
- `penaltySeconds`: positive integer added to adjusted time per wrong answer.
- `options`: tuple of exactly 4 unique strings.
- `answerIndex`: `0 | 1 | 2 | 3` pointing to the correct option.
- `difficulty`: `"easy" | "medium" | "hard"`.
- Include at least 10 questions for full Sprint 10 runs (5 minimum for Daily 5).

## How to Add a New Track

1. Create `src/data/tracks/<slug>.json` matching the exact schema above. Verify every `answerIndex` and `explanation`.
2. Import it in `src/data/tracks/index.ts` and append `<slug> as Track` to the `TRACKS` array.
3. If the track was listed in `src/data/tracks/coming-soon.ts`, remove its placeholder entry there.
4. Run `npx tsc --noEmit && npm run build`.

## Commands

```bash
npm run dev          # Start local dev server
npx tsc --noEmit     # Strict TypeScript check
npm run build        # Production build verification
npm run start        # Serve production build locally
```
