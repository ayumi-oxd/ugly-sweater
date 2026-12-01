// Cloudflare Turnstile server-side check, shared by generate-ai, save-sweater and report-sweater.
// If TURNSTILE_SECRET is not set (local dev), the check is skipped and a warning is logged.
// Always set TURNSTILE_SECRET in production.

export async function verifyTurnstile(token: string | undefined, remoteip: string): Promise<boolean> {
  const secret = Deno.env.get("TURNSTILE_SECRET");
  if (!secret) {
    console.warn("TURNSTILE_SECRET not set: bot check is DISABLED");
    return true;
  }
  if (!token) return false;
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret, response: token, remoteip }),
    });
    const data = await res.json();
    return Boolean(data.success);
  } catch {
    return false;
  }
}
