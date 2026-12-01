// Gallery fetch. GET ?page=1&pageSize=12
// Returns newest non-hidden sweaters with pagination. Uses service_role to
// read all (the anon SELECT policy already filters hidden, but we re-filter
// defensively here too).

import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

function json(text: unknown, status = 200) {
  return new Response(JSON.stringify(text), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });
  if (req.method !== "GET") return json({ error: "Method not allowed" }, 405);

  try {
    const url = new URL(req.url);
    const page = Math.min(10000, Math.max(1, parseInt(url.searchParams.get("page") ?? "1", 10) || 1));
    const pageSize = Math.min(48, Math.max(1, parseInt(url.searchParams.get("pageSize") ?? "12", 10) || 12));
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    const { data, error, count } = await supabase
      .from("sweaters")
      .select("id, spec, name, comment, reports, created_at", { count: "exact" })
      .eq("hidden", false)
      .order("created_at", { ascending: false })
      .range(from, to);

    if (error) return json({ error: "Could not load gallery." }, 500);

    return json({ items: data ?? [], total: count ?? 0, page, pageSize });
  } catch (err) {
    console.error("gallery failed:", err);
    return json({ error: "Something went wrong loading the gallery." }, 500);
  }
});
