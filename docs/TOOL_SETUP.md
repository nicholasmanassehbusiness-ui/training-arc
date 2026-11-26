# TrainingArc — Free Tool Setup

Every site, every quota, every step. Quotas were verified in **November 2026** and
these companies change them constantly — if a number looks different, trust the
site and update this file.

**Ground rule:** you need **one** paid thing to publish to a store (see §22). Nothing
else in this project costs money.

---

## 1. Accounts and installs (do this first, ~45 minutes)

| # | Account | Why | Card needed |
|---|---|---|---|
| 1 | GitHub | repo, CI, APK artifacts | No |
| 2 | Supabase | Postgres + auth + storage | No |
| 3 | Vercel | web hosting | No |
| 4 | Google AI Studio | Gemini API key (primary SENSEI model) | No |
| 5 | Groq Console | fallback model key | No |
| 6 | OpenRouter | last hosted fallback | No |
| 7 | Google account | Antigravity, Gemini app | No |
| 8 | ChatGPT | copy, tickets, SQL | No |
| 9 | Claude | architecture, review | No |
| 10 | bolt.new | UI prototypes | No |
| 11 | Manus | research | No |
| 12 | Arena (LMArena) | model bake-offs | No |
| 13 | Expo | mobile builds | No |

**On your machine:**

```bash
node -v            # need 20 or newer (24 works)
git --version
npm -v
```

Optional but recommended: **VS Code** (for Copilot + Windsurf), **Android Studio**
(only if you want local APK builds), **Ollama** (for unlimited local AI).

---

## 2. GitHub — the repo everything lands in

```bash
cd training-arc
git init -b main
git add -A
git commit -m "chore: scaffold TrainingArc (docs, PRD, core contract)"
```

**Create the repo (web UI):** github.com → **+** → **New repository** → name
`training-arc` → **Public** (public repos get unlimited Actions minutes) → don't
add a README → **Create**.

```bash
git remote add origin https://github.com/<you>/training-arc.git
git push -u origin main
```

**Or with the CLI** (if `gh` is installed and authenticated):

```bash
gh repo create training-arc --public --source=. --push
```

**Then:**
1. **Settings → Branches → Add branch protection rule** → `main` → require the CI
   check. This stops a free AI agent from pushing a broken build to main.
2. **Settings → Actions → General** → Workflow permissions → *Read and write*.
3. **Actions** tab → confirm the CI run is green.

**Quota:** unlimited public repos; 2,000 Actions minutes/month on private repos,
unlimited on public. Linux runners are free on public repos — the APK build costs
you nothing.

**Gotcha:** never commit `.env`. `.gitignore` already covers it. If you ever do,
rotate the key immediately — GitHub's secret scanning will email you.

---

## 3. Supabase — database, auth, photo storage

**Create:**
1. supabase.com → **Start your project** → sign in with GitHub.
2. **New project** → name `training-arc` → region closest to your users → generate
   a database password and save it in a password manager.
3. Wait ~2 minutes for provisioning.

**Get your keys:** Project → **Settings → API**:
- `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
- `anon public` → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `service_role` → `SUPABASE_SERVICE_ROLE_KEY` **(server only — never in a
  `NEXT_PUBLIC_` variable, never in the mobile app)**

**Apply the schema** (after task T06 creates the migration):
- Easiest: **SQL Editor** → paste `supabase/migrations/0001_init.sql` → **Run**.
- Or CLI: `npx supabase link --project-ref <ref>` then `npx supabase db push`.

**Storage:** Storage → **New bucket** → `form-photos` → **Private** (not public).
Then add the policy from [ARCHITECTURE §3](ARCHITECTURE.md).

**Auth:** Authentication → **Providers** → Email → enable. Turn **off** "Confirm
email" while developing so magic links don't need a working inbox; turn it back on
before launch. Authentication → **URL configuration** → Site URL `http://localhost:3000`
and add your Vercel URL later.

**Quota (free):** 500 MB database, 50,000 monthly active users, 1 GB file storage,
5 GB egress, max 2 active projects, **projects pause after 7 days of inactivity**.
That pause is why task T37 adds a cron ping.

**Gotcha:** the free project sleeps, it does not delete. If a user reports a dead
app, open the dashboard and restore it — data is intact.

---

## 4. Vercel — hosting the web app

1. vercel.com → **Sign up with GitHub**.
2. **Add New → Project** → import `training-arc`.
3. **Root Directory:** `apps/web`. Framework: Next.js (auto-detected).
4. **Environment Variables:** paste every server var from `.env.example`
   (`SUPABASE_*`, `GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY`,
   `NEXT_PUBLIC_*`). Set them for Production, Preview and Development.
5. **Deploy.** Every push to `main` redeploys.

**Quota (Hobby):** $0, 100 GB data transfer, 1M function invocations, 100
deployments/day. **Commercial use is not allowed on Hobby** — Vercel's terms limit it
to personal, non-commercial projects. TrainingArc v1 is free and non-commercial, so
this is fine. The moment you add payments or ads, move to Cloudflare Pages (free
tier allows commercial) or pay $20/mo.

**Gotcha:** serverless functions have a duration limit. Keep the SENSEI 8s-per-tier
timeout; if you ever chain all 5 tiers in one request you will hit it. That is what
the cap in T22 is for.

---

## 5. Gemini API — primary SENSEI model

1. aistudio.google.com → sign in with Google → **Get API key** → **Create API key**.
2. No billing account needed for the free tier. Do **not** enable billing.
3. Put it in `.env` as `GEMINI_API_KEY`.
4. Check your actual limits in AI Studio (Google shows them per project; they are no
   longer all published in docs). Requests reset at midnight Pacific.

**Use it for:** session critiques, weekly audits, form photos (it is the only free
tier in this stack that reads images reliably).

**Privacy caveat you must surface in the UI:** Google states free-tier content may be
used to improve their products. So: no photos unless the user opts in, say so at the
upload step, and keep `photo_opt_out` honest.

**Gotcha:** free-tier quota is per project, so a second app in the same project
shares it. Create a separate project for experiments.

---

## 6. Groq — fast text fallback

1. console.groq.com → sign in → **API Keys** → **Create API Key** → `GROQ_API_KEY`.
2. Free tier per model: **30 requests/min, 1,000 requests/day, 8,000 tokens/min,
   200,000 tokens/day** (gpt-oss-120b, gpt-oss-20b, qwen3.8-27b).
3. Set `SENSEI_MODEL_FALLBACK=openai/gpt-oss-120b`.

**Why it is tier 2:** it is dramatically faster than Gemini on short text, so a
timeout on tier 1 still returns something good in under a second.

---

## 7. OpenRouter — last hosted fallback

1. openrouter.ai → sign up → **Keys** → create → `OPENROUTER_API_KEY`.
2. Use only model ids ending in `:free`.
3. Free limits: **20 requests/min, 50 requests/day** (1,000/day after a one-time
   $10 credit purchase — do not bother; the rules engine is tier 5).

**Gotcha:** daily counter resets at 00:00 UTC; failed attempts also count. Never
put OpenRouter first in the ladder.

---

## 8. Ollama — unlimited local AI (the workhorse for data tasks)

Install from ollama.com (Windows/macOS/Linux), then:

```bash
ollama pull qwen3:8b            # good structured-output model, ~5GB
ollama pull llama3.2:3b         # tiny, fast, for bulk JSON
ollama serve                    # runs on http://127.0.0.1:11434
ollama run qwen3:8b "hello"     # sanity check
```

Set `OLLAMA_BASE_URL=http://127.0.0.1:11434` and `SENSEI_MODEL_LOCAL=qwen3:8b`.

**Use it for:**
- Generating the 60-exercise seed in batches (task T12) — unlimited, private, no quota.
- Rewriting quest copy in bulk.
- Testing the SENSEI prompt offline before spending a hosted call.
- Being tier 4 in the ladder on your dev machine.

**Reality check:** an 8B model writes worse critiques than Gemini Flash. It is for
volume and offline, not for the shipped default.

---

## 9. Google Antigravity — your main coding agent

**Install:** antigravity.google/download → Windows/macOS/Linux build → sign in with
your Google account. Free plan costs $0 and includes the app, the CLI (`agy`), IDE
extensions and a weekly-refreshed agent quota.

**Models on the free plan (check the in-app list, it changes):** Gemini 4 Hydrogen,
Gemini 3.8 Flash (listed as available until 30 Nov 2026), and some Claude models
with time-limited availability. Do not build a workflow that depends on one specific
model being free forever.

**First run:**
1. **Open folder** → `training-arc`.
2. Switch the agent to **Agent/plan mode** (it should read before it writes).
3. Paste **[Part 1 — Master Context](MASTER_PROMPT.md)** then
   **[Part 2 — Repo rule block](MASTER_PROMPT.md)**, then task T05's prompt.
4. Let it plan first. Read the plan. Then let it execute.
5. **Review the diff before accepting.** Free agents are confident and sometimes wrong.

**CLI:**
```bash
agy            # start the agent in the current directory
```
Use the CLI for one-file changes; use the app for multi-file features.

**Weekly routine:** Monday morning the quota refreshes. Spend it on the week's
biggest multi-file task (T05, T13, T21, T31). Do the small stuff in Copilot.

**Gotchas:**
- It will happily add a dependency. Say no unless the PRD needs it.
- It may "fix" a file you did not ask about. Reject those diffs.
- Always finish a session with `npm run verify`.

---

## 10. GitHub Copilot Free — autocomplete, not architecture

1. VS Code → Extensions → **GitHub Copilot** → Install → sign in with GitHub.
2. Free plan activates automatically: **2,000 completions/month**, chat and agent
   with a small monthly AI-credit allowance, **auto model selection only**.
3. Verify: status bar shows the Copilot icon; open a `.ts` file and type a comment.

**Spend it on:** boilerplate, prop types, YAML workflows, small test cases, "finish
this switch statement". **Do not** spend it on whole features — you will burn the
2,000 completions in two days.

**Quota hygiene:** Settings → `github.copilot.enable` → set `"*": false` and enable
only for `typescript`, `typescriptreact`, `yaml`. This stops it eating completions on
Markdown and JSON seed files (which Ollama does better anyway).

**Students:** if you have a `.edu` address, apply for Copilot Student — unlimited
completions, free. Worth 10 minutes.

---

## 11. Windsurf / Devin Desktop (ex-Codeium) Free — the second opinion

Codeium became Windsurf, and Windsurf's editor was rebranded **Devin Desktop** in
2026. The free tier gives unlimited tab completions with a limited agent quota.

1. Download the current free editor from the vendor's site → sign in.
2. Open the same `training-arc` folder.
3. **Use it for:** the exercise seed (T12) — huge repetitive JSON is exactly where an
   editor-side agent shines — and for a second read on a diff Copilot wrote.

**Gotcha:** never run two AI editors with inline completions at once; they fight and
both get worse. One at a time, per the docs of both tools.

---

## 12. Claude (free) — architecture and hard debugging

1. claude.ai → sign in. Free plan, no card.
2. Start a chat, paste **[Part 1]**, then the prompt pack.

**Project trick:** create a Project and upload `docs/PRD.md`,
`docs/ARCHITECTURE.md`, `packages/core/src/types.ts`. Every chat in that project then
already knows the product, so you stop re-explaining it.

**Best tasks:** T07 (design tokens), T21 (SENSEI route design before implementation),
debugging a sync bug (paste the real error + the file), reviewing a diff before you
merge it, P20 (unblock me).

**Free-plan reality:** message caps are tight. Use it for thinking, not typing.

---

## 13. ChatGPT (free) — copy, tickets, SQL, quick answers

chatgpt.com → sign in. Free tier is enough for everything in this project except
long multi-file refactors.

**Best tasks:** T30 (all copy), P12 (safety test data), SQL tweaks, regex, naming,
"turn this PRD section into 5 tickets", error-message wording.

**Trick:** paste the *actual* schema/section, not a description of it. "Here is
`types.ts`, write copy for it" beats "write copy for a training app".

---

## 14. Gemini (free app / AI Studio) — long context and vision

gemini.google.com, or AI Studio for a 1M-token context and file uploads.

**Best tasks:** T35 (paste the whole repo export, ask for a ranked bug list), reading
a screenshot of a broken layout, checking a long migration for missing RLS policies,
summarising 40 App Store reviews you collected in Manus.

**Gotcha:** it will summarise rather than verify. Ask for `file:line` on every claim.

---

## 15. Arena (LMArena) — model bake-offs

arena.ai (formerly lmarena.ai) → free, no key. **Battle** and **Side by Side** modes
both work without an account; a few features want one.

**How to use it for SENSEI (task T19):**
1. **Side by Side** → paste the SENSEI system prompt in one box, the user payload in
   the other.
2. Run the same payload against 3 models.
3. Score each reply with the rubric in P02.
4. Keep the winner's *behaviour*, not its exact words: copy any structural habit back
   into your system prompt, then re-run.

**Why bother:** the free tiers route you to different models than the ones you tested
by hand. This tells you which behaviours survive a model swap — especially JSON
validity and the safety rules.

**Privacy:** your prompts may be shared with the model providers whose answers you
are voting on. Use synthetic training data only. Never paste a real user's notes.

---

## 16. bolt.new — UI prototypes in ten minutes

bolt.new → sign in → free plan: **300K tokens/day, 1M tokens/month**, 10 MB uploads,
public + private projects, free hosting, Bolt branding on hosted sites.

**Use it for:** T08 (Today screen), the rank-up screen, the landing page look, the
empty states. It is excellent at "make this look like something" and bad at "respect
my TypeScript contracts".

**Workflow:**
1. Paste the P04 prompt.
2. Iterate on looks until it is right.
3. **Code view → download/export** the files.
4. Hand them to Antigravity with: *"Port this visual design into apps/web, keeping
   our types and tokens; do not copy its state management."*

**Quota tip:** when the daily tokens run out, **Code view edits are free** — you can
still tweak the generated code by hand all day.

**Never** point bolt at production data or paste secrets into it.

---

## 17. Manus — research that runs its own browser

manus.im → free plan: **300 credits/day** (plus 1,000 on signup), Manus 2.0 Lite,
1 concurrent task, 2 scheduled automations.

**Use it for:** T03 (market teardown), collecting App Store review themes, finding
public-domain calisthenics progression lists with licences, competitor pricing pages.

**Prompting it well:** give it sections and a URL requirement (P01 does this). Ask
for markdown so you can save it to `docs/research/`.

**Reality:** 300 credits is a handful of deep tasks per day, not an all-day agent.
Spend it on research you would otherwise do by hand for two hours.

**Never** let it log into your GitHub or Supabase.

---

## 18. Expo + EAS — Android and iOS builds

```bash
cd apps/mobile
npx expo login                                  # free account
npx expo start                                  # test in Expo Go on your phone
npx eas build -p android --profile preview      # APK, free tier
```

**EAS Free:** **15 Android + 15 iOS builds per month**, low-priority queue (can wait
30-90 min at peak), 60 min of CI/CD jobs, updates to 1,000 MAU. That is plenty for
this project: build at milestones, not on every commit.

**Install the APK:** download the artifact link on your phone, allow "install unknown
apps" for your browser, install.

**iOS without paying:**
- **PWA** (works today): Safari → Share → **Add to Home Screen**. Same backend, same
  features, offline works.
- **Expo Go** for development on your own device.
- **Local dev build** (`npx expo run:ios`) — Expo's docs note this is the only way to
  install a development build on an iPhone without a paid Apple Developer account.
- **App Store / TestFlight** requires the **$99/year** Apple Developer Program. No way
  around it. Do not let anyone tell you otherwise.

**Play Store:** one-time **$25** registration. Until then, sideload the APK — Android
allows it, and your users can too.

---

## 19. Desktop — PWA first, Tauri later

**PWA (v1, zero work):** open the deployed site in Chrome/Edge → address-bar install
icon → **Install**. On macOS Safari: **File → Add to Dock**. That is a real desktop
app window with offline caching.

**Tauri (v1.1, optional):** only if you want a `.msi`/`.dmg` installer. See P19.
Builds run on free GitHub runners (Windows/Linux on `ubuntu-latest` and
`windows-latest`, macOS on `macos-latest` which is slower but free for public repos).

---

## 20. The quota economy (verified November 2026)

| Tool | Free allowance | Resets | Best use | When it runs out |
|---|---|---|---|---|
| GitHub | unlimited public repos, free Actions on public | — | repo + CI + APK | — |
| Supabase | 500 MB DB · 50k MAU · 1 GB files · 2 projects | — (pauses after 7 idle days) | everything persistent | prune logs; ping via cron |
| Vercel Hobby | 100 GB transfer · 1M invocations · 100 deploys/day | monthly | web hosting (non-commercial) | Cloudflare Pages |
| Gemini API | per-project limits shown in AI Studio | midnight PT | primary critique + photos | Groq → OpenRouter → rules |
| Groq | 30 RPM · 1,000 RPD · 200k tokens/day per model | daily | fast critique fallback | OpenRouter |
| OpenRouter `:free` | 20 RPM · 50 RPD | 00:00 UTC | last hosted fallback | rules engine |
| Cloudflare Workers AI | 10,000 neurons/day | daily | backup inference if you move hosts | — |
| Copilot Free | 2,000 completions/mo + small credit allowance | monthly | boilerplate only | Antigravity / Ollama |
| Antigravity | weekly-refreshed agent quota | weekly | big multi-file tasks | Copilot / Ollama |
| Windsurf/Devin Free | unlimited tab, limited agent | — | seed data, second opinion | Antigravity |
| Claude free | message caps | rolling | architecture, debugging | ChatGPT |
| ChatGPT free | message caps | rolling | copy, SQL, tickets | Claude / Gemini |
| Gemini app | generous free | rolling | long-context review | AI Studio |
| Arena | free | — | model comparison | — |
| bolt.new | 300k tokens/day · 1M/month | daily / monthly | UI prototypes | free Code-view edits |
| Manus | 300 credits/day (+1,000 on signup) | daily | research | do it manually, it is one-off |
| Ollama | unlimited (your CPU/GPU) | never | bulk data, offline dev | — |
| EAS | 15 Android + 15 iOS builds/mo | monthly | APK / store builds | GitHub Actions local build |

### The fallback ladder, in human terms

If **Gemini** is out → **Groq**. If Groq is out → **OpenRouter**. If that is out →
your **local Ollama**. If your laptop is closed → the **rules engine** ships anyway
and the UI says "SENSEI is silent today". A user never sees an error page because
someone's free quota expired.

That single design decision is the difference between a toy and a product you can
leave running.

---

## 21. A working week

| Day | Spend | Do |
|---|---|---|
| Mon | Antigravity (quota just refreshed) | the week's biggest multi-file task |
| Tue | Copilot + Ollama | small edits + bulk data |
| Wed | Claude | design or debug the hard part |
| Thu | Antigravity (if any left) + GPT | feature completion + copy |
| Fri | bolt → Antigravity | visual polish, then port it in |
| Sat | Manus + Arena | research and model checks (cheap days) |
| Sun | none | `npm run verify`, merge, write the HANDOFF note |

---

## 22. Things that are genuinely not free

| Thing | Cost | Do you need it for v1? |
|---|---|---|
| Google Play listing | **$25 one-time** | No — sideload the APK |
| Apple Developer Program | **$99/year** | No — ship the PWA |
| Custom domain | ~$10-15/year | No — `*.vercel.app` is fine |
| Vercel Pro (if commercial) | $20/month | Only if you monetise |
| Supabase Pro | $25/month | Only past 500 MB / if you hate the pause |

**Total cost of v1 as specified: $0.**

---

## 23. Troubleshooting the free stack

| Symptom | Cause | Fix |
|---|---|---|
| `relation "profiles" does not exist` | migration not applied | Supabase SQL Editor → run `0001_init.sql` |
| Empty data, no error | RLS policy missing for that table | add the policy with `auth.uid()` |
| Auth redirect loops | Site URL / redirect URL mismatch | Supabase → URL configuration, add the exact origin |
| `401` from Supabase in the browser | using the service key client-side (or wrong anon key) | anon key in `NEXT_PUBLIC_*`, service key server-only |
| SENSEI always `fallback: true` | all keys missing or capped | check `.env`, then the per-user cap in `critique_usage` |
| Gemini 429 | free tier RPM/RPD | ladder should catch it; check `SENSEI_DAILY_LIMIT` |
| Vercel build fails on `@training-arc/core` | workspace not built / `transpilePackages` missing | add `transpilePackages: ["@training-arc/core"]` in `next.config.ts` |
| Expo can't reach the API on a phone | `localhost` means the phone itself | use your machine's LAN IP in `EXPO_PUBLIC_API_BASE_URL` |
| APK won't install | debug keystore vs existing app signature | uninstall the old app, reinstall |
| Supabase project paused | 7 days idle | restore in dashboard; keep the cron alive |
| Copilot completions gone | 2,000/month cap | switch inline off for non-code files, use Antigravity/Ollama |
| Antigravity quota gone | weekly cap | Copilot + Ollama for the rest of the week |
| `npm run verify` fails after an agent's change | agent outran its instructions | paste the error into P20 with the diff |

---

## 24. First 90 minutes, in order

1. Create the GitHub repo and push (30 min, §2).
2. Create Supabase, copy three keys into `.env` (§3).
3. Get a Gemini key (§5) and install Ollama (§8).
4. `npm install && npm run verify` — confirm green before you touch anything.
5. Open the repo in Antigravity (§9), paste Part 1 + Part 2 + task **T05**.
6. Deploy the shell to Vercel (§4) so you have a URL from day one.
7. Open `docs/TASK_BOARD.md` and start T06. One task at a time.

You do not need the other nine tools until week 2. Set them up as the board asks for
them, not before.
