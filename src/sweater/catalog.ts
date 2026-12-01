// Design spec contract shared between frontend and the AI edge function.
// The edge function imports a generated version of this catalog; the IDs here
// are the single source of truth for valid options.

export interface SweaterSpec {
  palette: [string, string, string]; // base, pattern/secondary, accent
  body_pattern: BodyPatternId;
  center_motif: CenterMotifId;
  top_border: BorderId;
  bottom_border: BorderId;
  text: string; // <= 20 chars
  extras: ExtraId[]; // subset of EXTRA_IDS
}

// Sweater colours come from the OXD design system palette (tokens/color.json in
// the design lib; also in supabase/functions/_shared/sweater.ts for the AI).
// Ranges are shown with plain colour names instead of OXD's names
// (Blue = Water, Green = Wilderness, Purple = Imagination, Red = Empathy,
// Orange = Spark, Grey = Space) so they make sense to everyone.
export const OXD_COLOR_RANGES = [
  { range: "Blue", colors: [["Dark", "#204371"], ["Base", "#1577aa"], ["Light", "#57aed3"], ["Lighter", "#bedde3"]] },
  { range: "Green", colors: [["Dark", "#066650"], ["Base", "#369244"], ["Light", "#8fd16a"], ["Lighter", "#d7efca"]] },
  { range: "Purple", colors: [["Dark", "#4c2d63"], ["Base", "#6a5793"], ["Light", "#9491c6"], ["Lighter", "#d9d6ea"]] },
  { range: "Red", colors: [["Dark", "#912c4c"], ["Base", "#dc4d48"], ["Light", "#f5846c"], ["Lighter", "#fcd3c1"]] },
  { range: "Orange", colors: [["Dark", "#be553f"], ["Base", "#e07e2e"], ["Light", "#f2c130"], ["Lighter", "#f6eca5"]] },
  { range: "Grey", colors: [["Black", "#000000"], ["Dark grey", "#6b6c6d"], ["Grey", "#aaacad"], ["Light grey", "#d9dbde"], ["Pale grey", "#ebedf0"]] },
] as const;

/** "#912c4c" -> "Red Dark" (undefined for colours outside the OXD palette) */
export function oxdColorName(hex: string): string | undefined {
  const h = hex.toLowerCase();
  for (const r of OXD_COLOR_RANGES) {
    for (const [shade, value] of r.colors) {
      // Grey shades are already full names ("Black", "Light grey")
      if (value === h) return r.range === "Grey" ? shade : `${r.range} ${shade}`;
    }
  }
  return undefined;
}

// [base, pattern, accent], all OXD colours
export const PALETTE_PRESETS: { name: string; colors: [string, string, string] }[] = [
  { name: "Classic", colors: ["#912c4c", "#fcd3c1", "#369244"] },
  { name: "Navy", colors: ["#204371", "#bedde3", "#dc4d48"] },
  { name: "Forest", colors: ["#066650", "#d7efca", "#f2c130"] },
  { name: "Plum", colors: ["#4c2d63", "#d9d6ea", "#f2c130"] },
  { name: "Rust", colors: ["#be553f", "#f6eca5", "#066650"] },
  { name: "Midnight", colors: ["#000000", "#ebedf0", "#dc4d48"] },
  { name: "Sunshine", colors: ["#f2c130", "#204371", "#dc4d48"] },
  { name: "Frost", colors: ["#57aed3", "#ebedf0", "#912c4c"] },
];

export const BODY_PATTERN_IDS = [
  "snowflake_grid",
  "polka_dots",
  "stripes",
  "argyle",
  "tiny_trees",
  "hearts",
] as const;
export type BodyPatternId = (typeof BODY_PATTERN_IDS)[number];
export const BODY_PATTERN_LABELS: Record<BodyPatternId, string> = {
  snowflake_grid: "Snowflake Grid",
  polka_dots: "Polka Dots",
  stripes: "Stripes",
  argyle: "Argyle",
  tiny_trees: "Tiny Trees",
  hearts: "Hearts",
};

export const CENTER_MOTIF_IDS = [
  "reindeer",
  "santa",
  "snowman",
  "christmas_tree",
  "cat_santa_hat",
  "gingerbread_man",
  "penguin",
  "llama",
  "dino_antlers",
  "pizza_tinsel",
  "yeti",
  "nutcracker",
] as const;
export type CenterMotifId = (typeof CENTER_MOTIF_IDS)[number];
export const CENTER_MOTIF_LABELS: Record<CenterMotifId, string> = {
  reindeer: "Reindeer",
  santa: "Santa",
  snowman: "Snowman",
  christmas_tree: "Christmas Tree",
  cat_santa_hat: "Cat in Santa Hat",
  gingerbread_man: "Gingerbread Man",
  penguin: "Penguin",
  llama: "Llama",
  dino_antlers: "Dino with Antlers",
  pizza_tinsel: "Pizza with Tinsel",
  yeti: "Yeti",
  nutcracker: "Nutcracker",
};

export const BORDER_IDS = [
  "zigzag",
  "candy_cane",
  "pixel_snowflakes",
  "holly",
  "checkerboard",
] as const;
export type BorderId = (typeof BORDER_IDS)[number];
export const BORDER_LABELS: Record<BorderId, string> = {
  zigzag: "Zigzag",
  candy_cane: "Candy Cane",
  pixel_snowflakes: "Pixel Snowflakes",
  holly: "Holly",
  checkerboard: "Checkerboard",
};

export const EXTRA_IDS = ["pompoms", "bells", "tinsel", "blinking_lights"] as const;
export type ExtraId = (typeof EXTRA_IDS)[number];
export const EXTRA_LABELS: Record<ExtraId, string> = {
  pompoms: "Pompoms",
  bells: "Bells",
  tinsel: "Tinsel",
  blinking_lights: "Blinking Lights",
};

export const ALL_OPTION_ARRAYS = {
  body_pattern: [...BODY_PATTERN_IDS],
  center_motif: [...CENTER_MOTIF_IDS],
  top_border: [...BORDER_IDS],
  bottom_border: [...BORDER_IDS],
  extras: [...EXTRA_IDS],
} as const;

export const MAX_TEXT_LEN = 20;
export const MAX_PROMPT_LEN = 100;
export const MAX_NAME_LEN = 30;
export const MAX_COMMENT_LEN = 140;
export const REPORT_HIDE_THRESHOLD = 3;
export const AI_RATE_PER_HOUR = 5;
export const SAVE_RATE_PER_HOUR = 3;

export function isSweaterSpec(v: unknown): v is SweaterSpec {
  if (typeof v !== "object" || v === null) return false;
  const s = v as Record<string, unknown>;
  if (!Array.isArray(s.palette) || s.palette.length !== 3 || !s.palette.every((c) => typeof c === "string" && /^#[0-9a-fA-F]{6}$/.test(c)))
    return false;
  if (typeof s.body_pattern !== "string" || !BODY_PATTERN_IDS.includes(s.body_pattern as BodyPatternId)) return false;
  if (typeof s.center_motif !== "string" || !CENTER_MOTIF_IDS.includes(s.center_motif as CenterMotifId)) return false;
  if (typeof s.top_border !== "string" || !BORDER_IDS.includes(s.top_border as BorderId)) return false;
  if (typeof s.bottom_border !== "string" || !BORDER_IDS.includes(s.bottom_border as BorderId)) return false;
  if (typeof s.text !== "string" || s.text.length > MAX_TEXT_LEN) return false;
  if (!Array.isArray(s.extras) || !s.extras.every((e) => typeof e === "string" && EXTRA_IDS.includes(e as ExtraId)))
    return false;
  return true;
}

export function normalizePrompt(p: string): string {
  return p.trim().toLowerCase().replace(/\s+/g, " ").slice(0, MAX_PROMPT_LEN);
}

export function randomSpec(): SweaterSpec {
  const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];
  const nExtras = Math.floor(Math.random() * 3);
  const extras = [...EXTRA_IDS].sort(() => Math.random() - 0.5).slice(0, nExtras);
  const preset = pick(PALETTE_PRESETS);
  return {
    palette: preset.colors,
    body_pattern: pick(BODY_PATTERN_IDS),
    center_motif: pick(CENTER_MOTIF_IDS),
    top_border: pick(BORDER_IDS),
    bottom_border: pick(BORDER_IDS),
    text: "",
    extras,
  };
}
