/*
# Lock down anon access + atomic rate limiting

## Why
The initial migration let the public anon key (shipped in the frontend) write
directly to tables, bypassing every check in the edge functions:
- anyone could UPDATE any sweater (deface name/comment, hide others' sweaters)
- anyone could INSERT sweaters directly (no rate limit, validation or profanity filter)
- anyone could SELECT the `ip` column of every sweater
- anyone could INSERT into prompt_cache (cache poisoning)

The frontend only talks to edge functions (which use service_role), so anon
needs no table access at all.

## Changes
1. Drop all anon/authenticated policies and grants on `sweaters` and `prompt_cache`.
2. Add `report_ip` table for per-IP hourly report rate limiting.
3. Add atomic quota functions so concurrent requests cannot exceed limits
   (previously read-then-upsert, which races).
*/

-- 1. remove anon / authenticated access
DROP POLICY IF EXISTS "anon_read_prompt_cache" ON prompt_cache;
DROP POLICY IF EXISTS "anon_insert_prompt_cache" ON prompt_cache;
REVOKE ALL ON prompt_cache FROM anon, authenticated;

DROP POLICY IF EXISTS "anon_select_sweaters" ON sweaters;
DROP POLICY IF EXISTS "anon_insert_sweaters" ON sweaters;
DROP POLICY IF EXISTS "anon_update_sweaters" ON sweaters;
REVOKE ALL ON sweaters FROM anon, authenticated;

REVOKE ALL ON sweater_reports, ai_usage_daily, ai_usage_ip, sweater_saves_ip FROM anon, authenticated;

-- 2. per-IP hourly report limit
CREATE TABLE IF NOT EXISTS report_ip (
  ip text NOT NULL,
  hour timestamptz NOT NULL,
  count int NOT NULL DEFAULT 0,
  PRIMARY KEY (ip, hour)
);
ALTER TABLE report_ip ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON report_ip FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON report_ip TO service_role;

-- 3. atomic quota helpers. Return true if a slot was consumed, false if the limit is reached.
CREATE OR REPLACE FUNCTION try_consume_ip_quota(p_table text, p_ip text, p_hour timestamptz, p_limit int)
RETURNS boolean
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  new_count int;
BEGIN
  IF p_table NOT IN ('ai_usage_ip', 'sweater_saves_ip', 'report_ip') THEN
    RAISE EXCEPTION 'invalid quota table: %', p_table;
  END IF;
  EXECUTE format(
    'INSERT INTO %1$I (ip, hour, count) VALUES ($1, $2, 1)
     ON CONFLICT (ip, hour) DO UPDATE SET count = %1$I.count + 1
     WHERE %1$I.count < $3
     RETURNING count',
    p_table)
  INTO new_count
  USING p_ip, p_hour, p_limit;
  RETURN new_count IS NOT NULL;
END;
$$;

CREATE OR REPLACE FUNCTION try_consume_daily_ai(p_day date, p_cap int)
RETURNS boolean
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  new_count int;
BEGIN
  INSERT INTO ai_usage_daily (day, count) VALUES (p_day, 1)
  ON CONFLICT (day) DO UPDATE SET count = ai_usage_daily.count + 1
  WHERE ai_usage_daily.count < p_cap
  RETURNING count INTO new_count;
  RETURN new_count IS NOT NULL;
END;
$$;

REVOKE ALL ON FUNCTION try_consume_ip_quota(text, text, timestamptz, int) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION try_consume_daily_ai(date, int) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION try_consume_ip_quota(text, text, timestamptz, int) TO service_role;
GRANT EXECUTE ON FUNCTION try_consume_daily_ai(date, int) TO service_role;
