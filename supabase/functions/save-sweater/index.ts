// Save a sweater to the public gallery.
// POST { spec: SweaterSpec, name: string, comment: string, turnstileToken?: string }
// - verifies Cloudflare Turnstile token (if TURNSTILE_SECRET set)
// - validates spec shape, poster name (1-30), comment (1-140)
// - profanity filter on name + comment (masks banned words)
// - per-IP rate limit 3 saves/hr (via service_role, using sweater_saves_ip table)
// - stores only the JSON spec (no images)

import { createClient } from "npm:@supabase/supabase-js@2.57.4";
import { MAX_NAME_LEN, MAX_COMMENT_LEN, isValidSpec, maskProfanity } from "../_shared/sweater.ts";
import { verifyTurnstile } from "../_shared/turnstile.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const SAVE_RATE_PER_HOUR = 3;

function json(text: unknown, status = 200) {
  return new Response(JSON.stringify(text), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}

function getClientIP(req: Request): string {
  // Prefer cf-connecting-ip (set by Cloudflare, not client-controllable).
  const cf = req.headers.get("cf-connecting-ip");
  if (cf) return cf.trim();
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}

function hourBucket(d = new Date()): string {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours())).toISOString();
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const body = await req.json().catch(() => ({}));
    const spec = body.spec;
    const nameRaw = typeof body.name === "string" ? body.name : "";
    const commentRaw = typeof body.comment === "string" ? body.comment : "";

    if (!isValidSpec(spec)) return json({ error: "That sweater design is invalid." }, 400);
    if (nameRaw.trim().length === 0) return json({ error: "Please add your name." }, 400);
    if (commentRaw.trim().length === 0) return json({ error: "Please add a short comment." }, 400);
    if (nameRaw.length > MAX_NAME_LEN) return json({ error: `Name must be ${MAX_NAME_LEN} characters or fewer.` }, 400);
    if (commentRaw.length > MAX_COMMENT_LEN) return json({ error: `Comment must be ${MAX_COMMENT_LEN} characters or fewer.` }, 400);

    const name = maskProfanity(nameRaw.trim());
    const comment = maskProfanity(commentRaw.trim());
    const ip = getClientIP(req);

    const turnstileToken = typeof body.turnstileToken === "string" ? body.turnstileToken : undefined;
    if (!(await verifyTurnstile(turnstileToken, ip))) {
      return json({ error: "Bot check failed. Please complete the check and try again." }, 403);
    }

    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    // rate limit: 3 saves / hr / ip (consumed atomically)
    const { data: ok, error: quotaErr } = await supabase.rpc("try_consume_ip_quota", {
      p_table: "sweater_saves_ip", p_ip: ip, p_hour: hourBucket(), p_limit: SAVE_RATE_PER_HOUR,
    });
    if (quotaErr) return json({ error: "Could not save your sweater. Please try again." }, 500);
    if (!ok) {
      return json({ error: "You've saved 3 sweaters this hour. Please come back later!" }, 429);
    }

    // store only whitelisted spec fields (no extra keys smuggled into jsonb)
    const cleanSpec = {
      palette: spec.palette,
      body_pattern: spec.body_pattern,
      center_motif: spec.center_motif,
      top_border: spec.top_border,
      bottom_border: spec.bottom_border,
      text: maskProfanity(spec.text),
      extras: Array.from(new Set(spec.extras)),
    };

    const { data, error } = await supabase
      .from("sweaters")
      .insert({ spec: cleanSpec, name, comment, ip })
      .select("id, created_at")
      .single();
    if (error) return json({ error: "Could not save your sweater. Please try again." }, 500);

    return json({ id: data.id, created_at: data.created_at });
  } catch (err) {
    console.error("save-sweater failed:", err);
    return json({ error: "Something went wrong saving your sweater." }, 500);
  }
});
