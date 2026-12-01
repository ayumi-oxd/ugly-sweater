// Shared sweater design-spec contract for the edge functions and the seed
// script (scripts/seed-gallery.ts). Mirrors src/sweater/catalog.ts.
//
// Keep this file free of imports: it is loaded both by Deno (edge functions)
// and by Node (seed script, via native TypeScript type stripping).

export const BODY_PATTERN_IDS = ["snowflake_grid", "polka_dots", "stripes", "argyle", "tiny_trees", "hearts"];
export const CENTER_MOTIF_IDS = [
  "reindeer", "santa", "snowman", "christmas_tree", "cat_santa_hat",
  "gingerbread_man", "penguin", "llama", "dino_antlers", "pizza_tinsel",
  "yeti", "nutcracker",
];
export const BORDER_IDS = ["zigzag", "candy_cane", "pixel_snowflakes", "holly", "checkerboard"];
export const EXTRA_IDS = ["pompoms", "bells", "tinsel", "blinking_lights"];

export const MAX_TEXT_LEN = 20;
export const MAX_PROMPT_LEN = 100;
export const MAX_NAME_LEN = 30;
export const MAX_COMMENT_LEN = 140;

// OXD design system colours (design lib tokens/color.json). The AI may only
// pick from these; mirrors OXD_COLOR_RANGES in src/sweater/catalog.ts.
export const OXD_COLORS = [
  "#204371", "#1577aa", "#57aed3", "#bedde3", // water
  "#066650", "#369244", "#8fd16a", "#d7efca", // wilderness
  "#4c2d63", "#6a5793", "#9491c6", "#d9d6ea", // imagination
  "#912c4c", "#dc4d48", "#f5846c", "#fcd3c1", // empathy
  "#be553f", "#e07e2e", "#f2c130", "#f6eca5", // spark
  "#000000", "#6b6c6d", "#aaacad", "#d9dbde", "#ebedf0", // space
];

// [base, pattern, accent] presets for random designs (mirrors PALETTE_PRESETS in catalog.ts)
const PALETTE_PRESETS: [string, string, string][] = [
  ["#912c4c", "#fcd3c1", "#369244"],
  ["#204371", "#bedde3", "#dc4d48"],
  ["#066650", "#d7efca", "#f2c130"],
  ["#4c2d63", "#d9d6ea", "#f2c130"],
  ["#be553f", "#f6eca5", "#066650"],
  ["#000000", "#ebedf0", "#dc4d48"],
  ["#f2c130", "#204371", "#dc4d48"],
  ["#57aed3", "#ebedf0", "#912c4c"],
];
const HEX = /^#[0-9a-fA-F]{6}$/;

export interface SweaterSpec {
  palette: [string, string, string];
  body_pattern: string;
  center_motif: string;
  top_border: string;
  bottom_border: string;
  text: string;
  extras: string[];
}

/** Random number source in [0, 1). Defaults to Math.random; the seed script passes a seeded one. */
export type Rng = () => number;

// ---------- prompt cache key ----------

export function normalizePrompt(p: string): string {
  return p.trim().toLowerCase().replace(/\s+/g, " ").slice(0, MAX_PROMPT_LEN);
}

export async function hashPrompt(normalized: string): Promise<string> {
  const data = new TextEncoder().encode(normalized);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

// ---------- spec generation / validation ----------

export function randomSpec(rng: Rng = Math.random): SweaterSpec {
  const pick = <T>(arr: T[]): T => arr[Math.floor(rng() * arr.length)];
  const shuffled = [...EXTRA_IDS];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return {
    palette: pick(PALETTE_PRESETS),
    body_pattern: pick(BODY_PATTERN_IDS),
    center_motif: pick(CENTER_MOTIF_IDS),
    top_border: pick(BORDER_IDS),
    bottom_border: pick(BORDER_IDS),
    text: "",
    extras: shuffled.slice(0, Math.floor(rng() * 3)),
  };
}

/** Keep every valid field of an untrusted spec; replace invalid ones with random valid options. */
export function coerceSpec(raw: unknown, rng: Rng = Math.random): SweaterSpec {
  const fallback = randomSpec(rng);
  if (typeof raw !== "object" || raw === null) return fallback;
  const r = raw as Record<string, unknown>;
  const oneOf = (v: unknown, ids: string[], fb: string) => (typeof v === "string" && ids.includes(v) ? v : fb);

  let palette = fallback.palette;
  if (Array.isArray(r.palette) && r.palette.length === 3 && r.palette.every((c) => typeof c === "string" && HEX.test(c))) {
    palette = r.palette as [string, string, string];
  }
  let extras = fallback.extras;
  if (Array.isArray(r.extras)) {
    extras = Array.from(new Set(r.extras.filter((e): e is string => typeof e === "string" && EXTRA_IDS.includes(e))));
  }
  return {
    palette,
    body_pattern: oneOf(r.body_pattern, BODY_PATTERN_IDS, fallback.body_pattern),
    center_motif: oneOf(r.center_motif, CENTER_MOTIF_IDS, fallback.center_motif),
    top_border: oneOf(r.top_border, BORDER_IDS, fallback.top_border),
    bottom_border: oneOf(r.bottom_border, BORDER_IDS, fallback.bottom_border),
    text: typeof r.text === "string" ? r.text.slice(0, MAX_TEXT_LEN) : "",
    extras,
  };
}

/** Strict check (no coercion) for specs submitted by users. */
export function isValidSpec(v: unknown): v is SweaterSpec {
  if (typeof v !== "object" || v === null) return false;
  const s = v as Record<string, unknown>;
  if (!Array.isArray(s.palette) || s.palette.length !== 3 || !s.palette.every((c) => typeof c === "string" && HEX.test(c))) return false;
  if (typeof s.body_pattern !== "string" || !BODY_PATTERN_IDS.includes(s.body_pattern)) return false;
  if (typeof s.center_motif !== "string" || !CENTER_MOTIF_IDS.includes(s.center_motif)) return false;
  if (typeof s.top_border !== "string" || !BORDER_IDS.includes(s.top_border)) return false;
  if (typeof s.bottom_border !== "string" || !BORDER_IDS.includes(s.bottom_border)) return false;
  if (typeof s.text !== "string" || s.text.length > MAX_TEXT_LEN) return false;
  if (!Array.isArray(s.extras) || !s.extras.every((e) => typeof e === "string" && EXTRA_IDS.includes(e))) return false;
  return true;
}

// ---------- profanity filter ----------

// Minimal word list; banned words are masked keeping the first letter. Extend as needed.
const BANNED = [
  "fuck", "shit", "bitch", "asshole", "bastard", "dick", "piss", "cunt",
  "slut", "whore", "nigger", "faggot", "retard", "damn", "crap",
];
const BANNED_RE = new RegExp(`\\b(${BANNED.join("|")})\\b`, "gi");
export function maskProfanity(s: string): string {
  return s.replace(BANNED_RE, (m) => m[0] + "*".repeat(Math.max(1, m.length - 1)));
}

// ---------- Claude request ----------

/** Smallest / cheapest current model. */
export const MODEL = "claude-haiku-5-5";

const SYSTEM_PROMPT = `You design ugly Christmas sweaters from a short user description.
Pick 3 contrasting colors from the allowed list: base sweater, secondary pattern, accent.
"text" is an optional short funny chest slogan (max 20 chars) or "".
"extras" has 0-2 items.
Only use option ids from the schema.`;

// Structured outputs: the API guarantees the reply matches this schema, so the
// option ids are always valid. Length/count limits can't be expressed in the
// schema and are enforced by coerceSpec.
const SPEC_SCHEMA = {
  type: "object",
  properties: {
    palette: { type: "array", items: { type: "string", enum: OXD_COLORS } },
    body_pattern: { type: "string", enum: BODY_PATTERN_IDS },
    center_motif: { type: "string", enum: CENTER_MOTIF_IDS },
    top_border: { type: "string", enum: BORDER_IDS },
    bottom_border: { type: "string", enum: BORDER_IDS },
    text: { type: "string" },
    extras: { type: "array", items: { type: "string", enum: EXTRA_IDS } },
  },
  required: ["palette", "body_pattern", "center_motif", "top_border", "bottom_border", "text", "extras"],
  additionalProperties: false,
};

/** Request body for client.messages.create(). The user prompt must already be normalized. */
export function buildClaudeRequest(normalizedPrompt: string) {
  return {
    model: MODEL,
    max_tokens: 200,
    // Tiny JSON-picking task: lowest effort, and thinking off so the whole
    // 200-token budget goes to the answer (thinking counts toward max_tokens).
    thinking: { type: "disabled" as const },
    output_config: {
      effort: "low" as const,
      format: { type: "json_schema" as const, schema: SPEC_SCHEMA },
    },
    system: [
      // Marked for prompt caching. Caching only starts once the cached prefix
      // reaches the model's minimum (512 tokens); this prompt is shorter, so the
      // prompt_cache DB table is the main cost saver.
      { type: "text" as const, text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" as const } },
    ],
    messages: [{ role: "user" as const, content: normalizedPrompt }],
  };
}

interface ClaudeResponseLike {
  stop_reason: string | null;
  content: { type: string; text?: string }[];
}

/** Parsed JSON from a Claude response, or null if there is no usable answer. */
export function extractSpecJson(response: ClaudeResponseLike): unknown | null {
  // "refusal" (safety classifier) or "max_tokens" -> no usable JSON
  if (response.stop_reason !== "end_turn") return null;
  const text = response.content.find((b) => b.type === "text")?.text;
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
