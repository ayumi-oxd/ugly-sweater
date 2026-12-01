// Report a sweater. One report per IP per sweater.
// POST { sweaterId: string, turnstileToken?: string }
// When reports reach the threshold (3), the sweater is auto-hidden.

import { createClient } from "npm:@supabase/supabase-js@2.57.4";
import { verifyTurnstile } from "../_shared/turnstile.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const REPORT_HIDE_THRESHOLD = 3;

function json(text: unknown, status = 200) {
  return new Response(JSON.stringify(text), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}

const REPORT_RATE_PER_HOUR = 10;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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
    const sweaterId = typeof body.sweaterId === "string" ? body.sweaterId : "";
    const turnstileToken = typeof body.turnstileToken === "string" ? body.turnstileToken : undefined;
    if (!UUID_RE.test(sweaterId)) return json({ error: "Invalid sweater id." }, 400);

    const ip = getClientIP(req);

    // bot check (reports can hide sweaters, so they must not be scriptable)
    if (!(await verifyTurnstile(turnstileToken, ip))) {
      return json({ error: "Bot check failed. Please try again." }, 403);
    }

    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    // per-IP hourly report limit
    const { data: ok, error: quotaErr } = await supabase.rpc("try_consume_ip_quota", {
      p_table: "report_ip", p_ip: ip, p_hour: hourBucket(), p_limit: REPORT_RATE_PER_HOUR,
    });
    if (quotaErr) return json({ error: "Could not submit report." }, 500);
    if (!ok) return json({ error: "Too many reports this hour. Please try again later." }, 429);

    // insert report (PK prevents duplicates from same IP)
    const { error } = await supabase
      .from("sweater_reports")
      .insert({ sweater_id: sweaterId, ip });
    if (error) {
      // unique violation = already reported by this IP
      if (error.code === "23505") return json({ alreadyReported: true });
      return json({ error: "Could not submit report." }, 500);
    }

    // count reports and auto-hide at threshold
    const { count } = await supabase
      .from("sweater_reports")
      .select("*", { count: "exact", head: true })
      .eq("sweater_id", sweaterId);

    const reportCount = count ?? 0;
    let hidden = false;
    if (reportCount >= REPORT_HIDE_THRESHOLD) {
      await supabase.from("sweaters").update({ reports: reportCount, hidden: true }).eq("id", sweaterId);
      hidden = true;
    } else {
      await supabase.from("sweaters").update({ reports: reportCount }).eq("id", sweaterId);
    }

    return json({ reportCount, hidden });
  } catch (err) {
    console.error("report-sweater failed:", err);
    return json({ error: "Something went wrong reporting this sweater." }, 500);
  }
});
