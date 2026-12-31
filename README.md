# SPLIT by FocusED

**The Monkeytype of SAT Math.**  
A fast, keyboard-first, distraction-free speed-drill platform for Digital SAT Math — built to turn accuracy into speed before test day.

- **Live App:** [split-focused.vercel.app](https://split-focused.vercel.app)
- **Parent Platform:** [FocusED](https://focused-edu.vercel.app)
- **Author:** [@umrzoq019](https://github.com/umrzoq019) · Telegram [@venerable19](https://t.me/venerable19) · [umrzoqprimqulov48@gmail.com](mailto:umrzoqprimqulov48@gmail.com)

## Features

- **Monkeytype-Style Drill Loop (`/`)** — Instant start with zero clutter. Modes: `time`, `questions`, `zen`, and `retry missed`. Live timer, accuracy %, running `s/q`, streak, and progress bar while you drill.
- **About 1,500 SAT-style Math questions** — served from Supabase (`split_questions`) with a small local fallback, across the four SAT Math domains, with Easy / Medium / Hard pools and code-drawn charts, graphs and shapes. At most 6 number variants per question pattern on admin import.
- **Crisp, Currency-Safe Math Rendering** — Clean equations, fractions, exponents, and radicals across stems, choices, and post-run reviews. Currency like `$12 … $7` stays plain text instead of being swallowed as math.
- **Keyboard-First UX & Anti-Repeat** — Customizable shortcuts (`restart`, `skip`, `flag`, auto-next), 11 live themes (Split's own FocusED, Serika Dark, VSCode, Carbon, Nord and Paper, plus FocusED's Light, Dark, Blue, Purple and Ink palettes), opt-in sound chimes, anti-copy protection, and a persistent 15-question anti-repeat cooldown.
- **Run Analytics & Sharing** — Post-run `q/min`, accuracy %, split-time curve, consistency score, avg time per question, weakest-subtopic bars, **drill weakest** one-click follow-up, and share text / WhatsApp / X intent.
- **Weak-Point Practice on FocusED** — After every session, each subtopic with a miss links straight to the matching FocusED SAT Math domain drill (`/mock-exams/drill/math/{algebra|advanced-math|geometry-trigonometry|problem-solving-data}/1`): next to the subtopic bars, in the "practice weak points on FocusED" panel, and beside every missed question in the review cards. Mapping lives in `src/lib/focusedLinks.ts` and is checked by `scripts/verify.ts`.
- **Transparent Session Saving** — Signed-in runs show `saving → saved · +XP · +tokens` with a profile link; guests see a clear device-only notice and a sign-in prompt, and rejected runs (suspended account, implausibly fast) explain why. XP, tokens, levels, streaks and leaderboards sync to the shared FocusED account (`/profile`, `/leaderboard`).
- **Question Reporting** — One-click `report bad question` on any answered question, stored in `split_question_flags` for review.
- **Locked Handles & Public Profiles (`/u/[username]`)** — Unique `a–z`, `0–9`, `_` usernames protected by a database-level 30-day cooldown and reserved-name guard.
- **Custom Badge System** — Styled badge pills with instant hover tooltips rendered on `/profile`, `/leaderboard`, and `/u/[username]`.
- **Admin Console (`/admin`)** — Role-gated (`is_admin` + RLS) management for questions (with live KaTeX preview), users, global notices, and custom badges.

## Tech Stack

- **Framework:** Next.js 15.5 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS v4 + CSS variable theming
- **Math:** KaTeX
- **Backend / Auth / DB:** Supabase (PostgreSQL + RLS + Google OAuth), strictly `split_*`-prefixed objects shared with FocusED
- **Hosting & Analytics:** Vercel + Vercel Web Analytics

## Security & Data Integrity

SQL migrations live in `supabase/` and are safe to re-run (`supabase/split_phase3.sql` is applied to the live project):

- **`split_phase3.sql`** — server-stamps `created_at` / `daily_date`, blocks suspended accounts, rejects impossible runs, recomputes accuracy and XP/tokens on the server (client-sent values are ignored), adds the `split_sessions_plausible` CHECK, tightens username / display-name / avatar guards, adds a username lookup index, rewrites RLS policies with one-time `(select auth.uid())` checks, removes `TRUNCATE` and surplus grants from `anon`/`authenticated`, hides suspended profiles from the public, and excludes them from `split_get_leaderboard`.
- **`split_focused_sat_math_import.sql`** — generated, idempotent import of 220 original FocusED SAT Math questions (`fed-*` rows, modules 2–11) and deactivation of 25 exact-duplicate `adv-*`/`alg-*` rows (keeping the lowest ID per group); applied to the live project. Result: 1,355 active questions. FocusED is the source of truth: FocusED's `scripts/build-split-sat-math.mjs` regenerates this SQL and the `fed-*` entries of `public/data/focused_sat_math_bank.json`, and FocusED CI fails if these two files drift from FocusED modules 2–11. After changing FocusED SAT Math content, rerun that builder, commit the regenerated files here, and apply the SQL to Supabase when its data changed.
- **`split_question_flags.sql`** — question report flags (own-row insert/select, admin manage).
- **`protect_profiles.sql`** — profile columns such as XP, tokens, streaks, badges and admin flags are locked to service-role/admin updates.
- **`score_guard.sql`** — audit queries and the earlier draft of the plausibility rule, superseded by `split_phase3.sql` part 2.

Known limit: the question bank (including answers) is readable with the publishable key so guests can drill offline, so a determined client could still script valid runs. Truly cheat-proof scores need server-side answer grading.

## Local Development

```bash
git clone https://github.com/umrzoq019/Split-by-FocusED.git
cd Split-by-FocusED
npm install
cp .env.example .env.local   # optional: add Supabase URL + anon key
npm run dev                  # http://localhost:3000
```

Without Supabase keys (or if the live bank cannot be reached), the app runs on a local 230-question fallback bank (`public/data/focused_sat_math_bank.json`): the 10-question starter set plus all 220 FocusED SAT Math questions. The 220 `fed-*` fallback rows are generated from FocusED modules 2–11 by FocusED's `scripts/build-split-sat-math.mjs` alongside the import SQL; do not hand-edit them.

## Checks

```bash
npm run build
npx next lint
```

## Credits

Built by Umrzoq Pimqulov (FocusED). AI tools, including Claude by Anthropic, helped write code, tests, documentation and many of the practice questions. Math is rendered with KaTeX; icons are from Lucide.

SAT® is a trademark registered by the College Board, which is not affiliated with and does not endorse this project.
