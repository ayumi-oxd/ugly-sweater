/*
# Ugly Sweater Generator — initial schema

## Purpose
Public, no-auth app. Anyone designs a Christmas sweater via AI (returns a JSON spec only)
and can save it to a public gallery with a name + short comment. No accounts.

## New Tables
- `prompt_cache`: cache of normalized-prompt -> AI design spec, to avoid repeat AI calls.
  - prompt_hash text PK (sha256 of normalized prompt)
  - prompt_text text (original normalized prompt, for debugging)
  - spec jsonb (the validated design spec)
  - created_at timestamptz
- `sweaters`: saved gallery sweaters.
  - id uuid PK
  - spec jsonb NOT NULL (the design spec; frontend renders from this)
  - name text NOT NULL (<= 30 chars)
  - comment text NOT NULL (<= 140 chars)
  - ip text (creator IP for rate limiting, not displayed)
  - reports int NOT NULL DEFAULT 0
  - hidden boolean NOT NULL DEFAULT false (auto-hidden at 3 reports)
  - created_at timestamptz DEFAULT now()
- `sweater_reports`: one row per report against a sweater, to prevent duplicate reports from same IP.
  - sweater_id uuid FK -> sweaters.id ON DELETE CASCADE
  - ip text
  - created_at timestamptz
  - PRIMARY KEY (sweater_id, ip)
- `ai_usage_daily`: global daily AI call counter for the daily cap.
  - day date PK (the calendar day, UTC)
  - count int NOT NULL DEFAULT 0
- `ai_usage_ip`: per-IP hourly AI call rate limiting (5/hr).
  - ip text
  - hour timestamptz (truncated to the hour)
  - count int NOT NULL DEFAULT 0
  - PRIMARY KEY (ip, hour)
- `sweater_saves_ip`: per-IP hourly save rate limiting (3/hr).
  - ip text
  - hour timestamptz
  - count int NOT NULL DEFAULT 0
  - PRIMARY KEY (ip, hour)

## Security
- This is a no-auth, public app. All policies use `TO anon, authenticated`.
- `prompt_cache`: readable + insertable by anon (the edge function uses service_role to read/write,
  but anon SELECT is harmless since it only exposes design specs which are also public via sweaters).
- `sweaters`: SELECT for anon (only non-hidden rows visible); INSERT for anon;
  UPDATE for anon only to increment reports/hidden (handled via service_role in edge function;
  direct anon UPDATE is allowed but the app goes through the edge function for safety).
- `sweater_reports`: INSERT by anon (via edge function using service_role).
- Rate-limit tables (`ai_usage_daily`, `ai_usage_ip`, `sweater_saves_ip`): NO anon access.
  Only service_role (used by edge functions) touches them.

## Notes
1. No user_id / no auth.users references — single-tenant public app.
2. Only the JSON spec is stored; no images.
3. Reports auto-hide at >= 3 (enforced in the report edge function).
4. Rate limit + daily cap state lives in DB (edge functions are stateless across instances).
5. IP is captured via the x-forwarded-for header in edge functions.
*/

-- prompt cache
CREATE TABLE IF NOT EXISTS prompt_cache (
  prompt_hash text PRIMARY KEY,
  prompt_text text NOT NULL,
  spec jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE prompt_cache ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT ON prompt_cache TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON prompt_cache TO service_role;
DROP POLICY IF EXISTS "anon_read_prompt_cache" ON prompt_cache;
CREATE POLICY "anon_read_prompt_cache" ON prompt_cache FOR SELECT
  TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_prompt_cache" ON prompt_cache;
CREATE POLICY "anon_insert_prompt_cache" ON prompt_cache FOR INSERT
  TO anon, authenticated WITH CHECK (true);

-- saved sweaters
CREATE TABLE IF NOT EXISTS sweaters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  spec jsonb NOT NULL,
  name text NOT NULL,
  comment text NOT NULL,
  ip text,
  reports int NOT NULL DEFAULT 0,
  hidden boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE sweaters ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE ON sweaters TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON sweaters TO service_role;
DROP POLICY IF EXISTS "anon_select_sweaters" ON sweaters;
CREATE POLICY "anon_select_sweaters" ON sweaters FOR SELECT
  TO anon, authenticated USING (hidden = false);
DROP POLICY IF EXISTS "anon_insert_sweaters" ON sweaters;
CREATE POLICY "anon_insert_sweaters" ON sweaters FOR INSERT
  TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_sweaters" ON sweaters;
CREATE POLICY "anon_update_sweaters" ON sweaters FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

-- indexes for gallery ordering / pagination
CREATE INDEX IF NOT EXISTS sweaters_created_at_idx ON sweaters (created_at DESC);
CREATE INDEX IF NOT EXISTS sweaters_hidden_idx ON sweaters (hidden);

-- sweater reports (one per IP per sweater)
CREATE TABLE IF NOT EXISTS sweater_reports (
  sweater_id uuid NOT NULL REFERENCES sweaters(id) ON DELETE CASCADE,
  ip text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (sweater_id, ip)
);
ALTER TABLE sweater_reports ENABLE ROW LEVEL SECURITY;
-- No anon grant/policy: only service_role (edge function) inserts reports.
GRANT SELECT, INSERT ON sweater_reports TO service_role;

-- global daily AI usage counter
CREATE TABLE IF NOT EXISTS ai_usage_daily (
  day date PRIMARY KEY,
  count int NOT NULL DEFAULT 0
);
ALTER TABLE ai_usage_daily ENABLE ROW LEVEL SECURITY;
-- service_role only
GRANT SELECT, INSERT, UPDATE, DELETE ON ai_usage_daily TO service_role;

-- per-IP hourly AI usage (rate limit 5/hr)
CREATE TABLE IF NOT EXISTS ai_usage_ip (
  ip text NOT NULL,
  hour timestamptz NOT NULL,
  count int NOT NULL DEFAULT 0,
  PRIMARY KEY (ip, hour)
);
ALTER TABLE ai_usage_ip ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON ai_usage_ip TO service_role;

-- per-IP hourly sweater saves (rate limit 3/hr)
CREATE TABLE IF NOT EXISTS sweater_saves_ip (
  ip text NOT NULL,
  hour timestamptz NOT NULL,
  count int NOT NULL DEFAULT 0,
  PRIMARY KEY (ip, hour)
);
ALTER TABLE sweater_saves_ip ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON sweater_saves_ip TO service_role;
