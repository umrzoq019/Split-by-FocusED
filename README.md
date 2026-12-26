# SPLIT by FocusED

**The Monkeytype of SAT Math.**  
A fast, keyboard-first, distraction-free speed-drill platform for Digital SAT Math — built to turn accuracy into speed before test day.

- **Live App:** [split-focused.vercel.app](https://split-focused.vercel.app)
- **Parent Platform:** [FocusED](https://focused-edu.vercel.app)
- **Author:** [@umrzoq019](https://github.com/umrzoq019) · Telegram [@venerable19](https://t.me/venerable19) · [umrzoqprimqulov48@gmail.com](mailto:umrzoqprimqulov48@gmail.com)

## Features

- **Monkeytype-Style Drill Loop (`/`)** — Instant start with zero clutter. Modes: `time`, `questions`, `zen`, and `retry missed`.
- **1,160+ KaTeX SAT Math Questions** — Served live from Supabase (`split_questions`) with automatic pagination and local JSON fallback. Balanced across **Algebra**, **Advanced Math**, **Geometry & Trigonometry**, and **Problem-Solving & Data Analysis** (`Easy`, `Medium`, `Hard`).
- **Crisp KaTeX Rendering** — Clean equations, fractions, exponents, and radicals across stems, choices, and post-run reviews.
- **Keyboard-First UX & Anti-Repeat** — Customizable shortcuts (`restart`, `skip`, `flag`, auto-next), 6 live themes, anti-copy protection, and a persistent 15-question anti-repeat cooldown.
- **Run Analytics & Sharing** — Post-run `q/min`, accuracy %, inline SVG split-time curve, weakest-subtopic link to **FocusED**, and 1-click score sharing.
- **Shared FocusED Accounts** — **Continue with Google** & magic link via Supabase Auth, synced XP, tokens, levels, streaks, and public leaderboards (`/leaderboard`).
- **Locked Handles & Public Profiles (`/u/[username]`)** — Unique `a–z`, `0–9`, `_` usernames protected by a database-level 30-day cooldown and reserved-name guard.
- **Custom Badge System** — Styled badge pills with instant hover tooltips rendered on `/profile`, `/leaderboard`, and `/u/[username]`.
- **Admin Console (`/admin`)** — Role-gated (`is_admin` + RLS) management for questions (with live KaTeX preview), users, global notices, and custom badges.

## Tech Stack

- **Framework:** Next.js 15.5 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS v4 + CSS variable theming
- **Math:** KaTeX
- **Backend / Auth / DB:** Supabase (PostgreSQL + RLS + Google OAuth), strictly `split_*`-prefixed objects shared with FocusED
- **Hosting & Analytics:** Vercel + Vercel Web Analytics

## Local Development

```bash
git clone https://github.com/umrzoq019/Split-by-FocusED.git
cd Split-by-FocusED
npm install
cp .env.example .env.local   # optional: add Supabase URL + anon key
npm run dev                  # http://localhost:3000
```

Without Supabase keys the app runs on a small starter question bank.

## Checks

```bash
npm run build
npx next lint
```
