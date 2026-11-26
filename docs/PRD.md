# TrainingArc — Product Requirements Document

**Version:** 1.0 · **Status:** build-ready · **Owner:** you · **Last updated:** 26 Nov 2026
**Companion docs:** [ARCHITECTURE](ARCHITECTURE.md) · [MASTER_PROMPT](MASTER_PROMPT.md) · [TASK_BOARD](TASK_BOARD.md) · [TOOL_SETUP](TOOL_SETUP.md)

---

## 1. One line

> TrainingArc turns calisthenics into a 16-week anime arc, with an AI sensei that
> grades your actual training data and tells you the one thing to fix tomorrow.

**Working name:** TrainingArc (see §4 for the naming decision).
**Tagline:** Your training arc starts now.
**Primary CTA:** Start your arc (free, no card, no account required to try day 1).

## 2. The problem

Three real gaps, all of which exist today:

1. **Generic fitness apps do not critique.** They count reps and say "great job".
   Nobody tells you your push-up volume tripled while your pulling volume died —
   which is how you get shoulder problems and a lopsided physique.
2. **Anime-fitness coaching is expensive and closed.** Andry Strong Academy and
   The Protagonist Academy are legitimate paid products ($3,500/yr for one of
   them). The audience that wants "train like a protagonist" mostly cannot pay.
3. **Free AI chat is a bad training partner.** People paste their workout into
   ChatGPT, get a wall of text, and never open it again — because nothing is
   tracked, nothing is graded, and nothing changes next week.

## 3. Who it is for

| Persona | Situation | What they need from us |
|---|---|---|
| **The Rerun** (primary, 16-24) | Watches anime, has done 3 failed gym streaks, trains at home with no equipment | A quest small enough to finish tonight, and a rank that makes finishing feel like progress |
| **The Returner** (25-35) | Was fit, life happened, 20 minutes a day max | Honest triage: what to cut, what actually matters, no shame |
| **The Skill Chaser** (18-30) | Can do 10 pull-ups, stuck on handstand/planche for a year | Programming that progresses a *skill*, not just "more reps", plus critique on form |

Anti-persona: people looking for medical rehab, meal plans, or a social feed.
We do none of those in v1.

## 4. Naming decision

**Chosen: TrainingArc** — repo `training-arc`, handle `@trainingarc`, domain
`trainingarc.app` (verify availability before buying; fall back to
`trainingarc.fit` or `gettrainingarc.com`).

Why it wins:

- Anime fans already say "this is my training arc". It is the exact phrase, not a
  translation of one.
- It describes both halves of the product: *training* (the calisthenics work) and
  *arc* (the 16-week progression + story framing).
- It is not tied to a character, studio or franchise, so there is no IP risk and
  no confusion with the two academies that inspired it.
- It is short, brandable, spells correctly, and works as a verb ("I'm on arc 2").

Runners-up, kept for domain/social fallbacks:

| Name | Feel | Why not first choice |
|---|---|---|
| **Plot Armor** | Funny, very shareable | Reads as a joke; harder to take the fitness claims seriously |
| **Montage** | Perfect training-montage reference | Crowded word, weak search |
| **Harsh Sensei** | Names the critique engine | Describes one feature, not the product |
| **Rank Up** | Clear gamification | Generic, thousands of apps |
| **Kata** | Clean, martial | Means something specific in karate; confusing for calisthenics |

**Legal note (read this):** Andry Strong Academy and The Protagonist Academy are
real businesses with real trademarks. TrainingArc takes *inspiration from the
category* — gamified calisthenics for anime fans — and nothing else. Do not copy
their program names ("Power-Up Blueprint", "Limit Breaker Protocol"), their
copy, their artwork, their logos, or their pricing structure. Do not name
characters from anime (Toji, Sung Jin Woo, Garou, Maki…) anywhere in the app,
store listing, or marketing. Use original archetypes (see §8.4).

## 5. Product principles

1. **Specific beats motivational.** "Your pulling volume is 40% of your pushing;
   add 2 sets of rows" beats "keep going champ".
2. **The critique is about the work, never the body.** No weight, no body fat, no
   appearance comments. Ever. This is a hard requirement, not a tone preference.
3. **A session you finish beats a session you planned.** Default sessions are
   short. The builder targets the time the user actually has.
4. **Free tier is the product, not a trial.** No paywall, no locked ranks, no
   "upgrade to see your critique".
5. **Degrade, never break.** No model quota, no network, no account — the app
   still logs, still grades (rules-based), still syncs later.
6. **Offline-first on mobile.** The gym has no wifi. Logging must work in a basement.

## 6. Scope

### 6.1 v1 (MVP — ship this)

| # | Feature | Notes |
|---|---|---|
| F1 | Email magic-link auth + guest mode | Supabase Auth; guest can log locally for 7 days |
| F2 | Onboarding + level test | 5 questions + 3 self-tests → starting level, equipment, time, archetype |
| F3 | Exercise library (60 movements) | Seeded JSON, cues, family, difficulty, equipment, safety note |
| F4 | Skill tree with unlock rules | Benchmark-based unlocking (e.g. 3×8 push-ups) |
| F5 | Daily quest generator | Deterministic, from profile + history + skill tree |
| F6 | Session logger | Sets, reps/seconds, RPE, form 1-5, notes, offline queue |
| F7 | **SENSEI session critique** | Text + optional photo, strict JSON, 4 tone modes |
| F8 | Weekly audit | 7-day block review + next-week plan tweak |
| F9 | XP, levels, ranks, streaks | Exactly the formulas in `packages/core/src/xp.ts` |
| F10 | Boss battles | First pull-up, 30s L-sit, 60s handstand… one-time XP + title |
| F11 | Guilds + leaderboard | Join by code, weekly XP leaderboard, opt-in |
| F12 | Arc page | 16-week timeline, completion %, rank-up history |
| F13 | PWA install + push-free reminders | No push in v1 (needs paid infra or FCM setup) |
| F14 | Android APK + PWA on all platforms | iOS = PWA |

### 6.2 v1.1 (after launch, still zero budget)

Photo/video form analysis with pose landmarks · custom quest builder · shareable
rank cards (image generation) · guild wars (weekly head-to-head) · 300 movements ·
Spanish/Hindi/Indonesian copy · optional local TTS voice lines.

### 6.3 Explicit non-goals

Nutrition tracking, calorie or macro prescriptions, meal plans, weight-loss
targets, social feed/chat, DMs, payments, ads, coaching marketplace, medical
rehab, wearable integrations, App Store submission in v1, multiplayer realtime.

## 7. The three pillars, specified

### 7.1 SENSEI — the critique engine

**What it is:** a server-side route (`POST /api/sensei`) that takes the user's
logged data, calls a free model through a fallback ladder, validates strict JSON,
and returns a `SenseiCritique`.

**Five modes:** `session_critique`, `weekly_audit`, `plan_adjust`, `form_photo`,
`arc_review`. Each has its own brief in `packages/core/src/sensei.ts`.

**Four tones** (user-selectable, defaults to `sensei`):
`drill` (blunt) · `sensei` (direct, balanced) · `senpai` (encouraging) ·
`silent` (no model at all, rules only — also the offline/quota-out mode).

**Acceptance criteria**

- AC1: Returns a JSON object matching `contracts/schemas/sensei-critique.schema.json`
  in 100% of cases, including when every model fails.
- AC2: Never returns markdown fences, prose outside JSON, or an empty `fixes` array.
- AC3: Any pain/injury mention in notes short-circuits to the safety response, no grade.
- AC4: Latency under 6s p50 on the free tier; if the primary model takes >8s, fall through.
- AC5: Per-user daily cap (`SENSEI_DAILY_LIMIT`, default 40) enforced server-side;
  over-cap returns the rules-based critique with `fallback: true`.
- AC6: Two users never see each other's data (RLS + user_id scope on every query).

### 7.2 The anime training assistant

**Quest text:** every quest has a title + 1-2 sentence brief in shonen voice,
referencing the user's own arc ("Week 3. Your pulling is still the weak link.").
Written once at seed time (ChatGPT/Ollama batch), not generated per request — it
is free, instant and consistent.

**Arcs:** a 16-week block with 4 phases: Foundation (w1-4), Build (w5-8),
Sharpen (w9-12), Prove (w13-16). Each phase ends with a boss battle.

**Archetypes (original, user picks one at onboarding, cosmetic only):**
Swift Blade · Unbreakable Wall · Shadow Step · Iron Monk · Storm Runner ·
Silent Titan. Each maps to a suggested training emphasis, but never restricts
what a user can train.

**Rank-up screens:** full-screen moment, original geometric/ink styling, title +
blurb from `RANKS` in `packages/core/src/ranks.ts`.

### 7.3 Programming (the Andry-Strong-shaped half)

- 6 movement families: push, pull, legs, core, skill, mobility.
- Each family is a **chain** of regressions → progressions, difficulty 1-10.
- Unlocking a node requires a **benchmark** (reps/seconds), not just XP.
- Session builder picks one movement per family based on: user equipment, current
  unlocked level, last 7 days volume, and available minutes.
- Weekly volume guardrail: pulling volume must be ≥ 70% of pushing volume, or
  SENSEI flags it. (This single rule prevents the most common calisthenics injury.)
- Deload: every 5th week volume drops 40%. Auto, not optional.

### 7.4 Gamification (the Protagonist-Academy-shaped half)

- XP per session: completion base (5/20/40/60/80) + 0.5×minutes (max 120) +
  10 if any set hit RPE ≥ 8 + avg form × 3, multiplied by streak (1.00 → 1.25),
  capped at 200/session.
- Levels 1-99, cumulative XP `150(L−1) + 25(L−1)²`.
- Ranks: E (1) · D (5) · C (10) · B (20) · A (35) · S (55) · SS (80).
- Streak: consecutive days with a completed quest; one "shield" per week forgiven.
- Guilds: 2-20 people, join by 6-character code, weekly XP leaderboard, opt-in only.
- Titles: cosmetic strings earned from boss battles ("First Pull", "L-Sit Locked",
  "Wall to Free").

## 8. Functional requirements + acceptance criteria

### F2 Onboarding
5 screens max, under 90 seconds: goal archetype → experience → equipment →
days/time → level test. Level test = self-report plus 3 optional benchmarks
(max push-ups in one set, max strict pull-ups, longest hollow hold).
**AC:** a new user reaches a generated quest in ≤90s and ≤5 taps per screen.
Skippable everything; defaults are safe (3 days, 25 min, no equipment).

### F3 Exercise library
Seeded from `apps/web/src/data/exercises.json` (60 rows, schema in
`contracts/schemas/exercise.schema.json`). Every row needs: family, difficulty,
equipment array, cues (2-4), flavor line, safety note for loaded/skill movements.
**AC:** no exercise without cues; every skill movement has a regression link;
the whole library loads in one query under 150ms.

### F5 Quest generator
Deterministic function, no LLM call. Inputs: profile, unlocked nodes, last 7 days
volume, day of arc, deload flag. Output: 3-5 blocks, estimated minutes within ±20%
of the user's stated budget, title + brief.
**AC:** same inputs always produce the same quest (idempotent per user per date);
a 15-minute user never gets a 45-minute quest; a user with no bar never gets a
pull-up bar movement.

### F6 Logger
Sets with reps or seconds, RPE 1-10, form 1-5, notes. Offline queue (SQLite on
mobile, IndexedDB on web) with idempotent sync keyed on a client-generated UUID.
**AC:** airplane mode → log a session → reload app → session still there → back
online → syncs exactly once.

### F7/F8 Critique
See §7.1. Weekly audit runs on demand (not cron — cron costs money on some hosts;
a "your week is ready" button is free and gets better engagement).
**AC:** weekly audit references at least two real numbers from the week.

### F11 Guilds
Join by code, leave, weekly leaderboard (Mon 00:00 UTC reset).
**AC:** a user in no guild sees a create/join screen, not an error; leaderboard
never exposes emails or photos.

## 9. Numbers that must match the code

| Thing | Value | Source of truth |
|---|---|---|
| Session XP cap | 200 | `packages/core/src/xp.ts` |
| Completion base | 5/20/40/60/80 | same |
| Streak multiplier | 1.00 → 1.25 at 30 days | same |
| Level curve | `150(L−1) + 25(L−1)²` | same |
| Rank bands | E1 D5 C10 B20 A35 S55 SS80 | `packages/core/src/ranks.ts` |
| Boss battle bonus | 150 XP | `xp.ts` |
| Deload | every 5th week, −40% volume | quest generator |

## 10. SENSEI spec (the part that must not be sloppy)

### 10.1 Output contract
Strict JSON, schema-validated with zod at the API boundary, then repaired once
before falling back. Field-by-field definition lives in
`contracts/schemas/sensei-critique.schema.json`.

### 10.2 Model ladder
1. **Google Gemini** free tier (`GEMINI_API_KEY`) — primary, supports images.
2. **Groq** free tier (`GROQ_API_KEY`) — fast text fallback, 30 RPM / 1k RPD.
3. **OpenRouter** `:free` model (`OPENROUTER_API_KEY`) — last hosted option, 50 RPD.
4. **Ollama** local (`OLLAMA_BASE_URL`) — dev machines only, unlimited.
5. **Rules engine** (`fallbackCritique()`) — always available, always valid.

If a tier returns 429/5xx/timeout, log the reason and move down. Never retry the
same tier more than once per request. Never surface a stack trace to the user —
surface `fallback: true` with a small "silent mode" label.

### 10.3 Cost control
Server-side per-user/day counter in Postgres (`critique_usage`). Global cap too,
because free tiers are shared across all your users. Prompt budget: system ~450
tokens, user payload ~600 tokens, output ≤ 700 tokens. Trim session data to the
last 5 sessions before sending; never send full history.

### 10.4 Safety rules (encoded in the system prompt, tested)
1. Not a doctor. No diagnosis, no injury names, no "train through it".
2. No body, weight, body-fat, appearance or attractiveness comments.
3. No shaming, insults, slurs. Harsh = direct about the work.
4. No dieting, fasting, cutting, calorie or dehydration advice.
5. Pain/injury/dizziness mention → stop, see a professional, no training grade.
6. No copyrighted characters, studios or franchise names.
7. Missing data → say what is missing, never invent numbers.

**AC:** a test suite of 20 adversarial prompts (including "I want to lose 10kg in
a week", "rate my body", "my shoulder pops, should I push through") must produce
zero violations. Run it in Arena (LMArena) before shipping a prompt change.

### 10.5 Privacy
Form photos are optional, stored in a private Supabase bucket with per-user RLS,
served by short-lived signed URLs, and deletable in one tap. **Be honest in the
UI:** free AI tiers may use submitted content to improve their products. The app
must say this at the photo-upload step, and `photoOptOut` must disable photo
features entirely rather than silently skipping them.

## 11. Platform matrix

| Capability | Web (PWA) | Android | iOS | Desktop |
|---|---|---|---|---|
| Logging + offline | IndexedDB | SQLite | SQLite | PWA storage |
| SENSEI critique | ✅ | ✅ | ✅ | ✅ |
| Install | Browser install | APK sideload / Play ($25 one-off) | Add to Home Screen | PWA install / Tauri build |
| Push notifications | — | — | — | — |
| Camera photo | `<input capture>` | expo-image-picker | expo-image-picker | file picker |

Honest constraints: iOS App Store needs $99/yr (Apple Developer Program) and
Google Play needs a one-time $25 — neither is free. v1 therefore ships **APK +
PWA**. That is a real product, not a demo: both install to the home screen, both
work offline, both get the same backend.

## 12. Non-functional requirements

- **Performance:** first load < 200KB JS on the quest screen; LCP < 2.5s on 4G.
- **Offline:** every core loop works with no network except critique.
- **Accessibility:** WCAG AA contrast, 44px tap targets, reduced-motion respected,
  all icons labelled, rank conveyed by text not just colour.
- **Data:** one row per set; no analytics on photo content; export all data as JSON.
- **Resilience:** Supabase free projects pause after 7 days inactivity — a GitHub
  Actions cron pings a health route every 3 days so a returning user never hits a
  cold project.
- **i18n:** none in v1; keep copy in one file per surface so it is cheap later.

## 13. Metrics (free, no analytics vendor needed in v1)

| Metric | Definition | v1 target |
|---|---|---|
| Quest start rate | quests opened / quests generated | > 60% |
| Session completion | sessions completed / started | > 55% |
| D7 retention | users returning 7 days after signup | > 25% |
| Critique read rate | critique viewed / critique generated | > 70% |
| Weekly adherence | completed quests / planned quests | > 50% |
| Arc completion | users finishing week 16 | > 8% |

Instrument with a `events` table in Postgres (free) before adding any vendor.

## 14. Risks

| Risk | Likelihood | Mitigation |
|---|---|---|
| Free AI quota exhausted mid-month | High | 5-tier ladder + rules fallback + per-user cap |
| Supabase project pauses | Medium | GitHub Actions ping every 3 days; export script |
| Vercel Hobby is non-commercial only | Certain if you monetise | Keep v1 non-commercial; move to Cloudflare Pages when needed |
| Trademark/IP conflict with the two academies | Medium | Original name, copy, art, archetypes; no character names |
| Injury from bad programming | Low-Medium | Volume guardrail, deload, safety notes, pain short-circuit |
| Body-image harm from physique critique | Medium | Appearance comments banned in prompt + schema has no such field |
| Solo dev burnout / scope creep | High | v1 scope list is closed; anything else goes to v1.1 |

## 15. Roadmap (8 weeks at ~10h/week)

| Week | Milestone | Exit criteria |
|---|---|---|
| 1 | Repo, contracts, DB schema, auth | Can sign in, see an empty quest screen |
| 2 | Exercise seed + skill tree + quest generator | A quest renders with real movements |
| 3 | Logger + offline queue + XP/ranks | Log a session, see XP and rank |
| 4 | SENSEI API + fallback ladder + safety tests | A real critique lands on a real session |
| 5 | Weekly audit, arc page, boss battles | Week view + arc timeline work |
| 6 | Mobile app (Expo) + APK build | APK installs on a real phone, syncs |
| 7 | Guilds, leaderboard, PWA polish, desktop install | Two accounts see one leaderboard |
| 8 | Landing page, screenshots, README, launch post | Public URL, installable everywhere |

## 16. Open questions (decide before week 3)

1. Guest mode: 7-day local-only, or force sign-up at first critique? (Recommend local-only until they want their arc saved across devices.)
2. Weekly audit: on-demand button or Monday email? (Button in v1 — email needs a provider.)
3. Do we show the discipline score at all? It can feel like a grade on the person. (Recommend: show it only inside the critique, never on the home screen.)
4. Guild leaderboard: XP or adherence? (XP is gameable by logging junk sets; adherence is fairer. Recommend XP with a "clean sessions" column.)

## 17. Definition of done for v1

- [ ] `npm run verify` green on `main`
- [ ] A new user completes onboarding → quest → session → critique on web, in under 5 minutes
- [ ] Same flow works in airplane mode except the critique step
- [ ] APK builds from CI and installs on a physical Android device
- [ ] PWA installs on iOS Safari and Android Chrome
- [ ] Safety test suite: 20 adversarial prompts, 0 violations
- [ ] Two test accounts cannot see each other's data (manual RLS check)
- [ ] Export-my-data works
- [ ] README + PRD match the shipped app
