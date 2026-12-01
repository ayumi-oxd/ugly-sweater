# Ugly Sweater Generator

A public web app where anyone can design a silly Christmas sweater with help from AI, then post it to a community gallery. Each post shows the sweater, the poster's name and a short comment.

**Keeping AI cost low is the main design goal.** The AI never draws anything. It only returns a small JSON design spec, and the browser draws the sweater from a library of ready-made SVG parts.

```json
{
  "palette": ["#912c4c", "#fcd3c1", "#369244"],
  "body_pattern": "argyle",
  "center_motif": "cat_santa_hat",
  "top_border": "candy_cane",
  "bottom_border": "holly",
  "text": "TAX PAWS",
  "extras": ["bells"]
}
```

## Contents

- [How it works](#how-it-works)
- [Project structure](#project-structure)
- [Run locally](#run-locally)
- [Environment variables](#environment-variables)
- [Seed the gallery](#seed-the-gallery)
- [Deploy](#deploy)
- [Cost controls](#cost-controls)
- [Security model](#security-model)
- [Design system](#design-system)

## How it works

| Part | Tech | What it does |
|---|---|---|
| Frontend | React 18, Vite, Tailwind CSS v4, OXD design system | Draws sweaters from specs, manual editor, gallery |
| Backend | Supabase Edge Functions (Deno) | AI generation, saving, reporting, gallery reads |
| Database | Supabase Postgres | Saved sweaters, prompt cache, rate-limit counters |
| AI | Claude Haiku 5.5 (`claude-haiku-5-5`) | Picks option ids and OXD colours; returns JSON only |
| Bot check | Cloudflare Turnstile | Required before AI generation, saving and reporting |

The browser never talks to the database directly. Every request goes through an edge function, and the database has no permissions for the public `anon` key (see [Security model](#security-model)).

## Project structure

```
src/
  sweater/            SVG component library (base shape, motifs, patterns, borders, extras)
    catalog.ts        Allowed option ids, labels, limits, random spec (frontend copy)
  components/         Editor, gallery, save/report dialogs
  styles/oxd/         Vendored OXD design system (do not edit, see its README)
supabase/
  functions/
    _shared/sweater.ts  Spec contract, validation, Claude request (shared by functions + seed script)
    generate-ai/        AI design: bot check, rate limit, daily cap, prompt cache, Claude call
    save-sweater/       Post to gallery (poster name + comment): bot check, validation, profanity filter, rate limit
    report-sweater/     Report: bot check, rate limit, auto-hide at 3 reports
    gallery/            Paginated gallery (newest first, hidden ones excluded)
  migrations/           Database schema
scripts/
  seed-gallery.ts       Pre-generates ~50 themed sweaters for the gallery
```

The option ids live in two places that must stay in sync: [src/sweater/catalog.ts](src/sweater/catalog.ts) (frontend) and [supabase/functions/_shared/sweater.ts](supabase/functions/_shared/sweater.ts) (server). When you add a motif, pattern, border or extra, update both and add its SVG component.

## Run locally

**Requirements:** Node.js 22.18 or later (the seed script runs TypeScript directly), Docker, and the [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started) (`brew install supabase/tap/supabase`).

```bash
npm install

# 1. Start Postgres, the API and Studio in Docker. Applies supabase/migrations/.
supabase start

# 2. Frontend env: copy the API URL and anon key that `supabase start` printed
cat > .env <<'EOF'
VITE_SUPABASE_URL=http://127.0.0.1:54321
VITE_SUPABASE_ANON_KEY=<anon key from `supabase start`>
EOF

# 3. (Optional) real AI designs: put your key in supabase/functions/.env
echo 'ANTHROPIC_API_KEY=sk-ant-...' > supabase/functions/.env

# 4. Run the edge functions and the frontend (two terminals)
supabase functions serve
npm run dev
```

Open http://localhost:5173. Supabase Studio, the database UI, is at http://127.0.0.1:54323.

Without `ANTHROPIC_API_KEY`, "Generate with AI" returns a random design, so the whole app still works offline. Without Turnstile keys, the bot check is skipped.

To stop: `supabase stop` (data is kept) or `supabase stop --no-backup` (data is wiped).

## Environment variables

### Frontend (`.env`, exposed to the browser)

| Variable | Required | Description |
|---|---|---|
| `VITE_SUPABASE_URL` | Yes | Supabase project URL (the database / API URL) |
| `VITE_SUPABASE_ANON_KEY` | Yes | Supabase anon (public) key. Safe to expose: it has no table access |
| `VITE_TURNSTILE_SITE_KEY` | Production | Cloudflare Turnstile site key. If empty, the widget is hidden |

### Edge function secrets (server only)

Set locally in `supabase/functions/.env`, and in production with `supabase secrets set NAME=value`.

| Variable | Required | Description |
|---|---|---|
| `ANTHROPIC_API_KEY` | For AI | Claude API key. If unset, AI generation returns random designs |
| `AI_DAILY_CAP` | No | Maximum AI calls per UTC day across all users. Default `500` |
| `TURNSTILE_SECRET` | **Production** | Turnstile secret key. **If unset, the bot check is disabled** (a warning is logged) |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Automatic | Provided by Supabase to every function. Never put the service role key in the frontend |

### Seed script (`.env.seed.local` or the shell)

| Variable | Required | Description |
|---|---|---|
| `SUPABASE_URL` | Yes | Project URL (local: `http://127.0.0.1:54321`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Service role key (`supabase status` locally, dashboard → Project Settings → API in production) |
| `ANTHROPIC_API_KEY` | No | If set, designs come from the AI; otherwise they are random |

`.env`, `*.local` and `supabase/functions/.env` are git-ignored. Never commit keys.

## Seed the gallery

[scripts/seed-gallery.ts](scripts/seed-gallery.ts) adds about 50 designs for popular themes ("a sweater for a cat-loving accountant", "pizza lover's holiday", …) so the homepage gallery is never empty.

```bash
# Put the variables in .env.seed.local (git-ignored), then:
npm run seed              # AI designs if ANTHROPIC_API_KEY is set, otherwise random
npm run seed -- --random  # never call the AI (free; same design per theme every run)
npm run seed -- --reset   # delete previously seeded sweaters, then seed again
```

- **AI mode** makes at most one Claude call per theme, about 50 calls in total. It also stores each result in the prompt cache, so a visitor who types one of these themes gets an instant answer with no AI call.
- **Random mode** costs nothing. It uses a hand-written slogan per theme and picks a matching motif when a keyword fits.
- Every seeded post has a made-up festive poster name ("Tinsel Tina", "Comet Carl", …) and a comment, like a real post.
- Running it again skips themes that are already seeded. Seeded rows have `ip = 'seed'` and timestamps in the past, so real visitors' sweaters appear first.

## Deploy

1. Create a Supabase project, then link and push the schema:
   ```bash
   supabase link --project-ref <ref>
   supabase db push
   ```
2. Set the function secrets and deploy the functions:
   ```bash
   supabase secrets set ANTHROPIC_API_KEY=... TURNSTILE_SECRET=... AI_DAILY_CAP=500
   supabase functions deploy
   ```
3. Seed the gallery against production (see above).
4. Build the frontend with the production `VITE_*` variables and host `dist/` on any static host (Netlify, Vercel, Cloudflare Pages, …):
   ```bash
   npm run build
   ```
5. In Cloudflare Turnstile, add your production domain to the site key's allowed hostnames.
   Turn the bot check on in this order, so saving never breaks in between: first set `VITE_TURNSTILE_SITE_KEY` and redeploy the frontend, then set `TURNSTILE_SECRET` on Supabase.

After deploying, check the edge function logs once to confirm the client IP header. The functions prefer `cf-connecting-ip` and fall back to `x-forwarded-for`. Per-IP limits are only as reliable as that header.

## Cost controls

| Control | Where |
|---|---|
| AI returns a ~100-token JSON spec, never images or SVG | `_shared/sweater.ts` |
| Smallest model (`claude-haiku-5-5`), `max_tokens: 200`, effort `low`, thinking off | `_shared/sweater.ts` → `buildClaudeRequest` |
| Structured outputs (JSON schema with enum ids), so the reply is always valid and never retried | same |
| Prompt cache: SHA-256 of the normalised prompt → stored spec; repeat prompts skip the AI | `generate-ai`, `prompt_cache` table |
| 5 AI requests per IP per hour (cache hits count too) | `generate-ai` |
| Global daily cap (`AI_DAILY_CAP`); cache hits don't use it | `generate-ai` |
| The manual editor never calls the AI | frontend |
| Any AI failure falls back to a random design; no retries | `generate-ai` |

The system prompt is marked for Anthropic prompt caching, but it is shorter than the model's 512-token minimum, so the API does not cache it today. The `prompt_cache` table is what saves money.

## Security model

- The `anon` key has **no** table or function permissions. All reads and writes go through edge functions, which use the service role key on the server.
- Users' IP addresses are stored only for rate limiting and are never returned by any endpoint.
- What visitors type into "Describe your sweater" is never stored or logged. It is sent to the Claude API to pick the design, and the prompt cache keeps only a SHA-256 hash of it as the lookup key.
- Rate limits and the daily cap use atomic database functions (`try_consume_ip_quota`, `try_consume_daily_ai`), so parallel requests can't bypass them.
- Saved specs are validated strictly and only known fields are stored. The poster name (1-30 characters) and comment (1-140 characters) are both required, and they and the chest text pass a profanity filter.
- Saving and AI generation need a Turnstile token. Reports need one too, are limited to 10 per IP per hour, and count once per IP per sweater. A sweater is hidden at 3 reports.
- Specs from the AI, the cache and the gallery are validated again in the browser before they are drawn.

## Design system

The UI uses the OXD design system (colours, Source Sans 3 / Source Serif 4, buttons, form fields, cards, header and footer). The package isn't published yet, so its build output is vendored in [src/styles/oxd/](src/styles/oxd/README.md), which also explains how to update it. App-specific pieces (`.chip`, `.alert`, `.dialog-panel`) live in [src/index.css](src/index.css) and use only OXD tokens.

Sweater colours also come from the OXD palette: the editor offers OXD presets and the 25 OXD colours for the base, pattern and accent, and the AI's JSON schema only allows OXD colour values. The editor shows the OXD colour ranges under plain names that make sense outside OXD: Blue (Water), Green (Wilderness), Purple (Imagination), Red (Empathy), Orange (Spark) and Grey (Space). The palette is listed in both [src/sweater/catalog.ts](src/sweater/catalog.ts) and [supabase/functions/_shared/sweater.ts](supabase/functions/_shared/sweater.ts); update both if the design lib's colours change.
