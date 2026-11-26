# TrainingArc

**Your training arc starts now.**

Calisthenics training with an AI sensei that actually critiques you, an anime-style
progression system, and a 16-week arc that levels you from blank slate to S-rank.
Web, Android, iOS and desktop — built with zero budget and free AI tools.

> ⚠️ **Not medical advice.** TrainingArc is a training tracker, not a doctor or
> physiotherapist. See [docs/PRD.md §16](docs/PRD.md) for the safety rules the app
> is required to enforce.

---

## What it is

Three ideas, one product:

| Borrowed from | Idea | How TrainingArc does it |
|---|---|---|
| **Critique AI** | An AI that reviews your work and tells you the truth | **SENSEI** — grades every session, audits every week, reviews form photos. Harsh, specific, never cruel. |
| **Anime training assistant** | The voice, the arcs, the montage energy | Daily quests, 16-week arcs, boss battles, rank-up screens, original archetypes — no copyrighted characters. |
| **Andry Strong Academy** | Real calisthenics programming that progresses | Skill tree + progressions (push → archer → pseudo planche…), 60 movements at launch → 300, time- and equipment-aware session builder. |
| **The Protagonist Academy** | Gamified fitness you actually stick to | XP, levels, ranks E→SS, streaks, guilds, leaderboards, avatar titles. |

**The daily loop:** open app → today's quest → do the work → log sets → SENSEI
grades you → XP → rank up → tomorrow's quest adapts.

## Platforms

| Platform | How it ships | Cost |
|---|---|---|
| **Web** | Next.js 15 PWA on Vercel, installable | $0 |
| **Android** | Expo / React Native APK via EAS free tier (15 builds/mo) or GitHub Actions | $0 to sideload |
| **iOS** | PWA now; Expo Go / local dev build for testing; App Store later | $0 now, $99/yr for App Store |
| **PC / Mac / Linux** | Installable PWA (0 work) or Tauri wrapper (optional) | $0 |

## Repo map

```
training-arc/
├── apps/
│   ├── web/            Next.js app + API routes (SENSEI lives here)
│   ├── mobile/         Expo / React Native (Android + iOS)
│   └── desktop/        Tauri wrapper (optional, wraps apps/web)
├── packages/
│   └── core/           Shared types, XP curve, ranks, SENSEI prompts + offline critique
├── contracts/schemas/  JSON Schemas the AI output must satisfy
├── docs/
│   ├── PRD.md          What we build and why (the source of truth)
│   ├── ARCHITECTURE.md Stack, data model, API, AI fallback ladder
│   ├── MASTER_PROMPT.md  Copy-paste prompts for every AI tool
│   ├── TASK_BOARD.md   Every task, which tool owns it, done-when
│   └── TOOL_SETUP.md   Step-by-step setup + quota for every free tool
├── scripts/smoke-core.js
└── .env.example
```

## Quickstart (web)

```bash
git clone https://github.com/<you>/training-arc.git
cd training-arc
npm install
npm run verify                 # typecheck + core smoke checks
cp .env.example .env           # fill in Supabase + one AI key
npm run dev -w apps/web        # http://localhost:3000
```

## Verify the shared logic

```bash
npm run verify
```

This typechecks `packages/core` and runs `scripts/smoke-core.js`, which asserts the
XP curve, rank bands, streak cap and that the offline critique always returns a
valid `SenseiCritique`. Any AI tool that touches `packages/core` must leave this green.

## The zero-budget rule

Every dependency, host and model in this project has a free tier that needs no
credit card. The full quota table, and what to do when a quota runs out, is in
[docs/TOOL_SETUP.md](docs/TOOL_SETUP.md).

**The AI fallback ladder is what makes it survivable:** Gemini free tier → Groq
free tier → OpenRouter `:free` models → local Ollama → deterministic rules-based
critique. The app never breaks because a quota is gone; it just stops sounding
like a sensei and starts sounding like a clipboard.

## Docs

1. [PRD](docs/PRD.md) — scope, features, acceptance criteria, safety, metrics
2. [Architecture](docs/ARCHITECTURE.md) — stack, schema, API, AI ladder, builds
3. [Master Prompt](docs/MASTER_PROMPT.md) — 17 copy-paste prompt packs
4. [Task Board](docs/TASK_BOARD.md) — 38 tasks, owner tool, done-when
5. [Tool Setup](docs/TOOL_SETUP.md) — every site, every quota, every step

## Licence

Code: MIT. Content (quests, copy, archetypes): original, written for this project.
Nothing here reproduces another product's programs, copy, artwork or branding.
