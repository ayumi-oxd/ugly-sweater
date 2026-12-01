// AI sweater generation edge function.
// POST { prompt: string, turnstileToken?: string }
// - validates prompt length
// - verifies Cloudflare Turnstile token (if TURNSTILE_SECRET set)
// - per-IP rate limit (5/hr) and global daily cap (AI_DAILY_CAP env, default 500)
// - prompt cache: SHA-256 of the normalized prompt -> spec in prompt_cache.
//   The prompt text itself is never stored or logged.
// - calls Claude Haiku 5.5 (smallest/cheapest) with structured outputs + max_tokens 200
// - validates/coerces AI JSON; invalid fields replaced with random valid options
// - never retries the AI call
//
// All state lives in Supabase tables (edge functions are stateless across instances).

import { createClient } from "npm:@supabase/supabase-js@2.57.4";
import Anthropic from "npm:@anthropic-ai/sdk@1.7.0";
import {
  MAX_PROMPT_LEN, normalizePrompt, hashPrompt, randomSpec, coerceSpec,
  buildClaudeRequest, extractSpecJson,
} from "../_shared/sweater.ts";
import { verifyTurnstile } from "../_shared/turnstile.ts";

const AI_RATE_PER_HOUR = 5;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

function json(text: unknown, status = 200, extra: Record<string, string> = {}) {
  return new Response(JSON.stringify(text), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json", ...extra },
  });
}

function getClientIP(req: Request): string {
  // Prefer cf-connecting-ip: set by Cloudflare in front of Supabase and not
  // client-controllable, unlike the first entry of x-forwarded-for.
  const cf = req.headers.get("cf-connecting-ip");
  if (cf) return cf.trim();
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}

function hourBucket(d = new Date()): string {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours())).toISOString();
}

function dayBucket(d = new Date()): string {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())).toISOString().slice(0, 10);
}

// Returns the parsed JSON spec, or null on any failure (caller falls back to random).
async function callClaude(apiKey: string, normalizedPrompt: string): Promise<unknown | null> {
  const client = new Anthropic({ apiKey, maxRetries: 0, timeout: 15_000 });
  try {
    const response = await client.messages.create(buildClaudeRequest(normalizedPrompt));
    const parsed = extractSpecJson(response);
    if (parsed === null) console.warn("generate-ai: no usable answer, stop_reason =", response.stop_reason);
    return parsed;
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) {
      console.warn("generate-ai: Anthropic rate limited");
    } else if (err instanceof Anthropic.APIError) {
      console.error(`generate-ai: Anthropic API error ${err.status}:`, err.message);
    } else {
      console.error("generate-ai: AI call failed:", err);
    }
    return null;
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const body = await req.json().catch(() => ({}));
    const promptRaw = typeof body.prompt === "string" ? body.prompt : "";
    const turnstileToken = typeof body.turnstileToken === "string" ? body.turnstileToken : undefined;

    if (promptRaw.length === 0) return json({ error: "Please describe your sweater." }, 400);
    if (promptRaw.length > MAX_PROMPT_LEN) return json({ error: `Prompt must be ${MAX_PROMPT_LEN} characters or fewer.` }, 400);

    const ip = getClientIP(req);

    // Turnstile bot check
    if (!(await verifyTurnstile(turnstileToken, ip))) {
      return json({ error: "Bot check failed. Please try again." }, 403);
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    // ---- per-IP hourly rate limit (5/hr), consumed atomically ----
    // Counts every request (including cache hits) so the button can't be spammed.
    const { data: ipOk, error: ipErr } = await supabase.rpc("try_consume_ip_quota", {
      p_table: "ai_usage_ip", p_ip: ip, p_hour: hourBucket(), p_limit: AI_RATE_PER_HOUR,
    });
    if (ipErr) return json({ error: "Something went wrong generating your sweater." }, 500);
    if (!ipOk) {
      return json({
        error: "You've reached the AI generation limit for this hour. You can still tweak your design by hand, or try again later.",
        limit: true,
      }, 429);
    }

    // ---- prompt cache ----
    const normalized = normalizePrompt(promptRaw);
    const hash = await hashPrompt(normalized);
    const { data: cached } = await supabase
      .from("prompt_cache")
      .select("spec")
      .eq("prompt_hash", hash)
      .maybeSingle();
    if (cached?.spec) {
      // cache hit -> no AI call, so it does not count against the daily AI cap.
      // Re-validate defensively in case the cache row was ever tampered with.
      return json({ spec: coerceSpec(cached.spec), cached: true });
    }

    // ---- no API key configured -> random spec (not cached, doesn't use the daily cap) ----
    const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
    if (!apiKey) {
      return json({ spec: randomSpec(), fallback: true });
    }

    // ---- global daily cap, consumed atomically (only when the AI is actually called) ----
    const dailyCap = parseInt(Deno.env.get("AI_DAILY_CAP") ?? "500", 10);
    const { data: dayOk, error: dayErr } = await supabase.rpc("try_consume_daily_ai", {
      p_day: dayBucket(), p_cap: dailyCap,
    });
    if (dayErr) return json({ error: "Something went wrong generating your sweater." }, 500);
    if (!dayOk) {
      return json({
        error: "Our daily AI design limit has been reached for everyone. You can still tweak your design by hand, or come back tomorrow.",
        dailyCap: true,
      }, 429);
    }

    // ---- call Claude (never retried; any failure -> random spec) ----
    const parsed = await callClaude(apiKey, normalized);
    const spec = coerceSpec(parsed);

    // cache only real AI results, so a transient failure doesn't pin a random
    // design to this prompt forever
    if (parsed !== null) {
      await supabase.from("prompt_cache").upsert({ prompt_hash: hash, spec });
    }

    return json({ spec });
  } catch (err) {
    console.error("generate-ai failed:", err);
    return json({ error: "Something went wrong generating your sweater." }, 500);
  }
});
