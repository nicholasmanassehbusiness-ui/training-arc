# TrainingArc — Task Board

38 tasks, 8 weeks at ~10 h/week. One task = one chat = one commit.
Prompt packs are in [MASTER_PROMPT.md](MASTER_PROMPT.md). Quotas are in
[TOOL_SETUP.md](TOOL_SETUP.md).

Legend: **A** = Antigravity · **CP** = Copilot Free · **CL** = Claude · **GPT** = ChatGPT
· **GM** = Gemini · **AR** = Arena · **BOLT** = bolt.new · **MN** = Manus
· **OL** = Ollama local · **WS** = Windsurf/Codeium · **YOU** = manual, no AI

---

## Phase 0 — Decisions (week 0, ~3h)

| ID | Task | Tool | Prompt | Done when |
|---|---|---|---|---|
| T01 | Reserve name: check domain + GitHub org + handle availability | YOU | — | `training-arc` repo name and one domain or fallback chosen |
| T02 | Create GitHub repo, push this scaffold, protect `main` | YOU | — | `npm run verify` green in Actions |
| T03 | Category teardown + exercise-data licence check | MN | P01 | `docs/research/market.md` has 5+ sources and a licence column |
| T04 | Decide the 4 open questions in PRD §16 | YOU | — | PRD §16 updated with decisions |

## Phase 1 — Foundation (week 1)

| ID | Task | Tool | Prompt | Done when |
|---|---|---|---|---|
| T05 | Monorepo scaffold: workspaces, Next 15, Tailwind, CI | A | P05 | CI green, `/today` renders |
| T06 | Supabase project + `0001_init.sql` + RLS + seed | A | P06 | Migration applies clean; 2 accounts isolated |
| T07 | Design tokens + screen inventory | CL | P03 | `tokens.css` in repo, AA ratios stated |
| T08 | Today-screen visual prototype | BOLT | P04 | Renders at 390px, components exported |
| T09 | Implement design tokens in `apps/web` | CP | P05 + tokens | Dark/light both pass AA |

## Phase 2 — Core loop (weeks 2-3)

| ID | Task | Tool | Prompt | Done when |
|---|---|---|---|---|
| T10 | Auth: magic link, guest mode, session helper | A | P07 | Sign in/out works, guest can train |
| T11 | Onboarding 6 screens + profile edit | A | P07 | Under 90s, skippable, refresh-safe |
| T12 | Exercise seed 60 rows (4 batches of 15) | OL + WS | P08 | All 60 validate, no orphan progressions |
| T13 | Skill tree + unlock benchmarks | A | P09 | Unlocking works from a logged session |
| T14 | Quest generator + smoke tests | A | P09 | Deterministic, minute budget, guardrail |
| T15 | Today screen with real quest data | A | P09 + P04 | Quest renders from DB, not mock |
| T16 | Session logger UI | A | P10 | Log a full session on a phone |
| T17 | Offline queue + idempotent sync (web) | A | P10 | Airplane-mode test passes |
| T18 | XP, ranks, streak on finish | A | P10 | XP matches `xp.ts`, rank-up fires |

## Phase 3 — SENSEI (week 4)

| ID | Task | Tool | Prompt | Done when |
|---|---|---|---|---|
| T19 | Voice bake-off: pick model + prompt tweaks | AR | P02 | Winner + one prompt fix written down |
| T20 | Free keys: Gemini, Groq, OpenRouter | YOU | — | Keys in `.env` locally, Vercel later |
| T21 | `/api/sensei` route + 5-tier ladder + zod | CL → A | P11 | Killing each key still returns valid JSON |
| T22 | Per-user + global daily caps | A | P11 | Cap holds; over-cap = rules fallback |
| T23 | Critique UI (grade, verdict, fixes, keep) | A | P11 + P03 | Reads well on a 360px screen |
| T24 | Safety test suite (20 cases) | GPT + AR | P12 | `npm run test:safety` green, 0 violations |
| T25 | Photo path: signed upload, private bucket, opt-out | A | P11 | Photo never public; delete works |

## Phase 4 — Depth (week 5)

| ID | Task | Tool | Prompt | Done when |
|---|---|---|---|---|
| T26 | Weekly audit mode + "your week is ready" | A | P11 | References 2+ real numbers |
| T27 | Arc page (16 weeks, phases, history) | A | P13 | Matches `RANKS` and `totalXpForLevel` |
| T28 | Boss battles + titles | A | P13 | First pull-up clears and pays 150 XP |
| T29 | Guilds + leaderboard | A | P13 | Two accounts, one board, no PII |
| T30 | Copy pass: quests, ranks, empty states | GPT | P14 | `copy.ts` in repo, no banned phrases |

## Phase 5 — Mobile (week 6)

| ID | Task | Tool | Prompt | Done when |
|---|---|---|---|---|
| T31 | Expo app: tabs, auth, quest, logger | A | P15 | Runs in Expo Go on a real phone |
| T32 | SQLite cache + outbox on mobile | A | P15 | Offline log syncs on reconnect |
| T33 | APK build from GitHub Actions | CP | P16 | APK artifact installs on a phone |
| T34 | PWA: manifest, icons, install prompt, offline shell | CP | — | Installs on iOS Safari + Android Chrome |

## Phase 6 — Ship (weeks 7-8)

| ID | Task | Tool | Prompt | Done when |
|---|---|---|---|---|
| T35 | Whole-repo review + fix top 3 | GM + A | P18 | Review doc + 3 fixes merged |
| T36 | Landing page + screenshots | BOLT → A | P17 | Lighthouse mobile ≥ 90 |
| T37 | Keep-alive cron + health route | CP | ARCHITECTURE §8 | Supabase project stays awake |
| T38 | Launch: README, release, post | GPT | P17 | Public URL + release notes |

---

## Week-by-week plan

| Week | Tasks | Focus | Quota note |
|---|---|---|---|
| 0 | T01-T04 | Decide, research | Manus ~300 credits; spend it all here once |
| 1 | T05-T09 | Scaffold, DB, design | Heaviest Antigravity week |
| 2 | T10-T13 | Auth, onboarding, seed | Ollama does the bulk data |
| 3 | T14-T18 | Quest, logger, XP | Antigravity + Copilot |
| 4 | T19-T25 | SENSEI | Arena + Claude + Antigravity |
| 5 | T26-T30 | Arc, guilds, copy | Antigravity + ChatGPT |
| 6 | T31-T34 | Mobile + APK | EAS free tier (2 builds) |
| 7 | T35-T37 | Review, landing, cron | Gemini long-context |
| 8 | T38 | Launch | ChatGPT copy |

## If you fall behind

Cut in this order (never cut a safety task):

1. T28 boss battles → v1.1
2. T29 guilds → v1.1
3. T25 photos → v1.1 (keep text critique)
4. T34 PWA polish → ship as a website
5. T36 landing page → ship the README as the landing page

**Never cut:** T22 caps, T24 safety tests, T17 offline sync, T18 XP correctness.
Those four are what make it a product instead of a demo.

## Definition of done for the whole board

- [ ] `npm run verify` green, `npm run test:safety` green
- [ ] Web: onboarding → quest → session → critique in under 5 minutes
- [ ] Offline logging works and syncs exactly once
- [ ] APK installs and syncs
- [ ] PWA installs on iOS and Android
- [ ] Two accounts cannot see each other's data
- [ ] Export JSON works
- [ ] Docs match the shipped app
