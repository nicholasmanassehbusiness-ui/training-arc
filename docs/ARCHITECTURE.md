# TrainingArc — Architecture

Read [PRD.md](PRD.md) first for *what*. This is *how*.

---

## 1. Stack (all free tier, no credit card)

| Layer | Choice | Why |
|---|---|---|
| Monorepo | npm workspaces | Zero extra tooling; pnpm optional later |
| Web | Next.js 15 App Router + Tailwind + TypeScript | One deploy for UI + API; PWA-ready |
| Mobile | Expo SDK 53+ / React Native + Expo Router | Same TS, real store builds, free EAS tier |
| Desktop | PWA install (v1) → Tauri v2 (v1.1) | PWA is 0 work; Tauri gives a real installer |
| Shared logic | `packages/core` | XP/ranks/prompts in one place, no drift |
| DB + auth + storage | Supabase free (Postgres, magic link, private bucket) | 500MB DB, 50k MAU, 1GB storage |
| Hosting | Vercel Hobby (non-commercial) → Cloudflare Pages if monetised | Deploy on push, free |
| AI | Gemini free → Groq free → OpenRouter `:free` → Ollama → rules | Never breaks |
| CI/builds | GitHub Actions | Free minutes; APK + Tauri artifacts |
| Analytics | Postgres `events` table | $0, no vendor, no cookie banner |
| Design | Figma free / code-first tokens | 3 free files is enough |

## 2. Repo layout (target)

```
apps/
  web/
    src/app/(marketing)/page.tsx
    src/app/(app)/today/page.tsx
    src/app/(app)/arc/page.tsx
    src/app/(app)/sensei/page.tsx
    src/app/(app)/guild/page.tsx
    src/app/(app)/profile/page.tsx
    src/app/api/sensei/route.ts        # the critique endpoint
    src/app/api/quests/route.ts
    src/app/api/sessions/route.ts
    src/app/api/photos/route.ts        # signed upload URLs
    src/app/api/health/route.ts        # pinged by cron
    src/lib/{supabase,sensei,ratelimit}.ts
    src/data/exercises.json            # 60 seeded movements
    public/manifest.webmanifest, sw.js
  mobile/
    app/(tabs)/{today,arc,sensei,guild,profile}.tsx
    src/lib/{api,db,queue}.ts          # SQLite + offline queue
    app.json, eas.json
  desktop/
    src-tauri/{tauri.conf.json,Cargo.toml,src/main.rs}
packages/core/src/{types,xp,ranks,sensei,index}.ts
contracts/schemas/*.json
supabase/migrations/*.sql
scripts/smoke-core.js
docs/*
```

## 3. Data model

Full SQL goes in `supabase/migrations/0001_init.sql`. Shape:

```sql
-- identity: Supabase auth.users is the parent; profiles is the app's public row
create table profiles (
  user_id uuid primary key references auth.users on delete cascade,
  handle text unique not null,
  display_name text not null,
  height_cm int, bodyweight_kg numeric,
  days_per_week int not null default 3 check (days_per_week between 2 and 6),
  session_minutes int not null default 25 check (session_minutes between 10 and 90),
  equipment text[] not null default '{none}',
  goal_archetype text not null default 'swift_blade',
  critique_style text not null default 'sensei'
    check (critique_style in ('drill','sensei','senpai','silent')),
  photo_opt_out boolean not null default false,
  arc_started_at date not null default current_date,
  xp_total int not null default 0 check (xp_total >= 0),
  created_at timestamptz not null default now()
);

create table exercises (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  family text not null check (family in ('push','pull','legs','core','skill','mobility','conditioning')),
  difficulty int not null check (difficulty between 1 and 10),
  equipment text[] not null default '{none}',
  cues text[] not null,
  flavor text not null,
  safety_note text,
  regression_of text references exercises(slug),
  progression_of text references exercises(slug)
);

create table user_skills (
  user_id uuid references profiles on delete cascade,
  exercise_slug text references exercises(slug),
  unlocked_at timestamptz not null default now(),
  best_reps int, best_seconds int,
  primary key (user_id, exercise_slug)
);

create table quests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  date date not null,
  title text not null, brief text not null,
  blocks jsonb not null,                 -- QuestBlock[]
  estimated_minutes int not null,
  xp_reward int not null,
  boss_battle jsonb,
  status text not null default 'open' check (status in ('open','done','skipped')),
  unique (user_id, date)                 -- idempotent generation
);

create table sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  quest_id uuid references quests on delete set null,
  started_at timestamptz not null,
  completed_at timestamptz,
  planned_minutes int not null,
  actual_minutes int,
  completion int check (completion between 1 and 5),
  xp_awarded int not null default 0,
  photo_path text,                       -- private bucket path, never a URL
  notes text,
  client_id uuid unique                  -- idempotency key from the client
);

create table set_logs (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references sessions on delete cascade,
  exercise_slug text not null,
  reps int, seconds int, weight_kg numeric,
  rpe int check (rpe between 1 and 10),
  form_quality int check (form_quality between 1 and 5)
);

create table critiques (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  session_id uuid references sessions on delete set null,
  mode text not null,
  model text not null,                   -- 'gemini' | 'groq' | 'openrouter' | 'ollama' | 'rules'
  fallback boolean not null default false,
  payload jsonb not null,                -- validated SenseiCritique
  created_at timestamptz not null default now()
);

create table critique_usage (            -- daily cap, server-side only
  user_id uuid references profiles on delete cascade,
  day date not null,
  count int not null default 0,
  primary key (user_id, day)
);

create table guilds (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  join_code text unique not null,        -- 6 chars, uppercase
  owner_id uuid not null references profiles on delete cascade,
  created_at timestamptz not null default now()
);

create table guild_members (
  guild_id uuid references guilds on delete cascade,
  user_id uuid references profiles on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (guild_id, user_id)
);

create table xp_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  kind text not null, amount int not null,
  ref_id uuid, at timestamptz not null default now()
);

create table events (                    -- lightweight analytics
  id bigserial primary key,
  user_id uuid, name text not null, props jsonb,
  at timestamptz not null default now()
);
```

### RLS (this is the whole security model — get it right once)

```sql
alter table profiles enable row level security;
create policy "own profile" on profiles
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- same pattern on quests, sessions, critiques, xp_events, critique_usage
-- exercises + guilds: readable by all authenticated users, writable by owner only
-- guild_members: visible to fellow members (join via a security-definer function)

create policy "members read guild members" on guild_members for select
  using (guild_id in (select guild_id from guild_members where user_id = auth.uid()));
```

Photos: bucket `form-photos`, `private`, path `${user_id}/${uuid}.jpg`, policy
`(storage.foldername(name))[1] = auth.uid()::text`. Read via 60-second signed URLs only.

## 4. API surface (Next.js route handlers)

| Route | Method | Purpose | Auth |
|---|---|---|---|
| `/api/sensei` | POST | Run a critique through the ladder | user |
| `/api/quests/today` | GET | Get-or-create today's quest | user |
| `/api/sessions` | POST | Create session + sets, award XP | user |
| `/api/sessions/:id` | PATCH | Finish/update a session | user |
| `/api/photos` | POST | Signed upload URL for a form photo | user |
| `/api/leaderboard` | GET | `?scope=guild:<id>` or `global` | user |
| `/api/health` | GET | DB ping for the cron keep-alive | public |

Every handler: resolve the Supabase session → derive `user_id` **server-side** →
scope all queries by it. Never accept a `user_id` from the client body.

## 5. SENSEI request/response

```jsonc
// POST /api/sensei
{
  "mode": "session_critique",
  "sessionId": "…",            // server loads the session; client sends no raw data
  "photoPath": null            // optional, must belong to the caller
}
```

Server flow:

1. Auth → load profile + session + last 5 sessions (trimmed).
2. Check `critique_usage` cap → if over, return `fallbackCritique()`.
3. If notes match a pain pattern → return the safety response immediately.
4. Call tier 1 with `senseiSystemPrompt(style)` + `critiqueUserPrompt(payload)`,
   `responseMimeType: "application/json"`, temperature 0.6, max 700 tokens, 8s timeout.
5. Parse JSON → zod validate → one repair retry → next tier.
6. Insert into `critiques`, increment usage, return.

```ts
// src/lib/sensei.ts — sketch
const TIERS = [
  { name: "gemini",     call: callGemini },
  { name: "groq",       call: callGroq },
  { name: "openrouter", call: callOpenRouter },
  { name: "ollama",     call: callOllama },
] as const;

export async function runSensei(input: CritiquePayload, style: CritiqueStyle) {
  for (const tier of TIERS) {
    try {
      const raw = await withTimeout(tier.call(systemPrompt, userPrompt), 8000);
      const parsed = critiqueSchema.safeParse(safeJsonParse(raw));
      if (parsed.success) return { critique: parsed.data, model: tier.name };
    } catch (err) { logTierFailure(tier.name, err); }
  }
  return { critique: fallbackCritique(toFallbackInput(input)), model: "rules" };
}
```

## 6. Offline strategy

**Web:** IndexedDB store `outbox` → on `online` event, replay queued sessions with
their `client_id`. Server upserts on `client_id` unique index → exactly-once.
**Mobile:** `expo-sqlite` tables `cache_quests`, `cache_sessions`, `outbox`; sync on
app foreground + pull-to-refresh. Critique is the only online-only action; queue
the request and show "SENSEI will review this when you're back".

## 7. Build & release matrix

| Target | Command | Where | Artifact |
|---|---|---|---|
| Web | `npm run build -w apps/web` | Vercel on push to `main` | live URL |
| Android (dev) | `npx expo run:android` | local, needs Android Studio | dev build on device |
| Android (APK) | `eas build -p android --profile preview` | EAS free (15/mo) | installable APK |
| Android (CI) | `.github/workflows/android.yml` → `expo prebuild` + `gradlew assembleRelease` | GitHub Actions | APK artifact |
| iOS (test) | `npx expo run:ios` on a Mac, or Expo Go | local | dev build |
| iOS (store) | `eas build -p ios` + `eas submit` | needs $99/yr Apple Developer | .ipa |
| Desktop | PWA "Install app" | any Chromium | app window |
| Desktop (Tauri) | `npm run tauri build` | local or Actions | .msi/.dmg/.AppImage |

`eas.json` profiles: `development` (dev client), `preview` (APK, internal), `production` (AAB).

## 8. Keep-alive (so a free Supabase project never sleeps on your users)

```yaml
# .github/workflows/keepalive.yml
on:
  schedule: [{ cron: "0 6 */3 * *" }]
  workflow_dispatch:
jobs:
  ping:
    runs-on: ubuntu-latest
    steps:
      - run: curl -fsS "${{ secrets.APP_HEALTH_URL }}" || exit 1
```

## 9. Environment

See [`.env.example`](../.env.example). Rules:
`NEXT_PUBLIC_*` is public — never a key. `SUPABASE_SERVICE_ROLE_KEY` and all model
keys exist only in Vercel env vars and `.env` (gitignored). Mobile gets only
`EXPO_PUBLIC_*` values and talks to the Next API for anything sensitive.

## 10. Definition of "architecturally done"

- No logic duplicated between web and mobile beyond UI (all of it in `packages/core`)
- No AI key reachable from a client bundle
- Every table has RLS on, with a policy that references `auth.uid()`
- Every write path is idempotent (`client_id` or `unique(user_id, date)`)
- Every external call has a timeout and a fallback
