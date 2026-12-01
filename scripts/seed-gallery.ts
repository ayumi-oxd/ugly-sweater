// Seed the public gallery with ~50 designs for popular themes. Each post has a
// sweater, a (made-up, festive) poster name and a comment, like real posts.
//
//   npm run seed            # AI designs if ANTHROPIC_API_KEY is set, otherwise random
//   npm run seed -- --random  # never call the AI (free, deterministic per theme)
//   npm run seed -- --reset   # delete previously seeded sweaters first
//
// Env (from the shell or .env.seed.local):
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY   required (bypasses RLS; never ship to the browser)
//   ANTHROPIC_API_KEY                         optional (AI mode)
//
// AI results are also written to prompt_cache, so when a visitor types one of
// these themes later the app answers from the cache with no AI call.
// Safe to re-run: themes that are already seeded are skipped.

import { createClient } from "@supabase/supabase-js";
import Anthropic from "@anthropic-ai/sdk";
import {
  buildClaudeRequest, coerceSpec, extractSpecJson, hashPrompt, normalizePrompt,
  randomSpec, MODEL, type Rng, type SweaterSpec,
} from "../supabase/functions/_shared/sweater.ts";

const SEED_IP = "seed"; // marks seeded rows in sweaters.ip

interface Theme { prompt: string; name: string; comment: string; slogan: string }

const THEMES: Theme[] = [
  { prompt: "a sweater for a cat-loving accountant", name: "Tinsel Tina", comment: "Debits, credits and whiskers.", slogan: "TAX PAWS" },
  { prompt: "coffee addict who never sleeps", name: "Comet Carl", comment: "Powered by bean juice since 6am.", slogan: "DECAF? NEVER" },
  { prompt: "pizza lover's holiday", name: "Pepper Mint", comment: "Extra cheese, extra cheer.", slogan: "EXTRA CHEESE" },
  { prompt: "dinosaur fan christmas", name: "Dino Dan", comment: "Rawr-some holidays.", slogan: "TREE-REX" },
  { prompt: "llama drama holiday party", name: "Lola Llama", comment: "Fleece Navidad!", slogan: "FLEECE NAVIDAD" },
  { prompt: "penguin ice skating party", name: "Frosty Fran", comment: "Cool, calm and slightly slippery.", slogan: "CHILL OUT" },
  { prompt: "yeti on a ski holiday", name: "Yuki the Yeti", comment: "Big feet, bigger hugs.", slogan: "YETI SET GO" },
  { prompt: "classic nutcracker ballet", name: "Nutty Nate", comment: "Crushing it this season.", slogan: "NUT CRACKIN" },
  { prompt: "gingerbread bakery chaos", name: "Ginger Gwen", comment: "Fresh from the oven.", slogan: "OH SNAP" },
  { prompt: "snowman who loves summer", name: "Sunny Snowman", comment: "Some people are worth melting for.", slogan: "HOT TAKE" },
  { prompt: "reindeer games champion", name: "Dash Dasher", comment: "Fastest hooves on the roof.", slogan: "SLEIGH ALL DAY" },
  { prompt: "santa on vacation", name: "Holly Day", comment: "Gone fishing. Back Dec 24.", slogan: "OUT OF OFFICE" },
  { prompt: "software developer debugging on christmas", name: "Debug Dev", comment: "It works on my sleigh.", slogan: "GIT MERRY" },
  { prompt: "gamer holiday sweater", name: "Pixel Pat", comment: "Achievement unlocked: festive.", slogan: "LEVEL UP" },
  { prompt: "knitting grandma vibes", name: "Nana Knits", comment: "Made with love and 40 colours of yarn.", slogan: "KNIT HAPPENS" },
  { prompt: "dog walker in the snow", name: "Rover Rae", comment: "Walkies in a winter wonderland.", slogan: "SNOW DOGS" },
  { prompt: "plant parent winter", name: "Fern Fir", comment: "My only plant that hasn't died.", slogan: "FIR REAL" },
  { prompt: "taco tuesday on christmas", name: "Taco Toni", comment: "Wrapped like a burrito.", slogan: "FELIZ TACO" },
  { prompt: "sushi lover holiday", name: "Maki Mo", comment: "Rolling into the new year.", slogan: "ROLL WITH IT" },
  { prompt: "rock and roll christmas", name: "Rocky Rudolph", comment: "Turn the carols up to eleven.", slogan: "ROCK ON" },
  { prompt: "disco party at the north pole", name: "Disco Del", comment: "Mirror ball meets mistletoe.", slogan: "DISCO ELF" },
  { prompt: "80s retro neon holiday", name: "Neon Nico", comment: "Like, totally festive.", slogan: "RAD-OLPH" },
  { prompt: "space astronaut christmas", name: "Astro Ash", comment: "Ho ho Houston.", slogan: "HO HO HOUSTON" },
  { prompt: "pirate holiday", name: "Captain Cocoa", comment: "Arrr you ready for Christmas?", slogan: "YO HO HO HO" },
  { prompt: "wizard school winter feast", name: "Wanda Wand", comment: "Accio presents!", slogan: "ACCIO GIFTS" },
  { prompt: "cozy book club", name: "Bookish Bea", comment: "Curled up with a good book.", slogan: "READ & CHEER" },
  { prompt: "yoga teacher holiday calm", name: "Zen Zoe", comment: "Inhale cookies, exhale stress.", slogan: "NAMA-SLEIGH" },
  { prompt: "gym bro christmas", name: "Swole Santa", comment: "Lifting spirits and weights.", slogan: "SLEIGH GAINS" },
  { prompt: "marathon runner in the snow", name: "Marathon Max", comment: "26.2 miles of cheer.", slogan: "RUN RUDOLPH" },
  { prompt: "chef cooking christmas dinner", name: "Chef Chris", comment: "Yes chef, ho ho ho.", slogan: "YES CHEF" },
  { prompt: "hot chocolate marshmallow overload", name: "Marsh Mallow", comment: "More marshmallows than cocoa.", slogan: "COCOA LOCO" },
  { prompt: "candy cane factory", name: "Candy Kai", comment: "Striped and slightly sticky.", slogan: "MINT CONDITION" },
  { prompt: "ugly sweater contest winner", name: "Ugly Ugo", comment: "Ugliness is in the eye of the judges.", slogan: "UGLY & PROUD" },
  { prompt: "office holiday party", name: "Office Olive", comment: "Per my last email: merry Christmas.", slogan: "PER MY LAST" },
  { prompt: "teacher on winter break", name: "Teacher Ted", comment: "Gold stars for everyone.", slogan: "GOLD STAR" },
  { prompt: "nurse working the holiday shift", name: "Nurse Noel", comment: "Scrubs under the sweater.", slogan: "ON CALL ELF" },
  { prompt: "farmer christmas on the ranch", name: "Farmer Fay", comment: "Hay, it's the holidays.", slogan: "MOO-Y XMAS" },
  { prompt: "beach christmas in australia", name: "Bondi Ben", comment: "Board shorts and tinsel.", slogan: "SANDY CLAWS" },
  { prompt: "hockey fan winter", name: "Puck Pete", comment: "Shoots, scores, sleighs.", slogan: "PUCK YEAH" },
  { prompt: "soccer fan christmas", name: "Goalie Gabi", comment: "Back of the net, Santa!", slogan: "GOAL TIDINGS" },
  { prompt: "cat knocking ornaments off the tree", name: "Kitty Kate", comment: "It was like that when I got here.", slogan: "NOT SORRY" },
  { prompt: "dog in a santa hat", name: "Good Boy Gus", comment: "Good boy, nice list.", slogan: "SANTA PAWS" },
  { prompt: "bird watcher winter", name: "Birdie Bo", comment: "In a pear tree, obviously.", slogan: "TWEET TIDINGS" },
  { prompt: "music teacher carols", name: "Carol Singer", comment: "In perfect four-part harmony.", slogan: "FA LA LA" },
  { prompt: "movie night christmas classics", name: "Kevin's Cousin", comment: "Keep the change, ya filthy elf.", slogan: "KEEP THE CHANGE" },
  { prompt: "minimalist scandinavian christmas", name: "Hygge Hanna", comment: "Less is more. More is also fine.", slogan: "HYGGE" },
  { prompt: "maximalist everything sparkly", name: "Sparkle Sam", comment: "If it can sparkle, it does.", slogan: "EXTRA AF" },
  { prompt: "grumpy person who hates christmas", name: "Grumpy Greg", comment: "Festively unimpressed.", slogan: "BAH HUMBUG" },
  { prompt: "new year's eve countdown", name: "Countdown Cleo", comment: "3, 2, 1, sweater!", slogan: "HAPPY NEW YEAR" },
  { prompt: "elf workshop overtime", name: "Elfie", comment: "Unionising the workshop since 1823.", slogan: "ELF EMPLOYED" },
];

// ---------- helpers ----------

// Random mode only: pick a centre motif that matches the theme when a keyword fits.
const MOTIF_KEYWORDS: [RegExp, string][] = [
  [/\bcat\b/, "cat_santa_hat"], [/dino/, "dino_antlers"], [/pizza|taco|sushi|chef/, "pizza_tinsel"],
  [/llama|farm/, "llama"], [/penguin|ice|hockey/, "penguin"], [/yeti|ski/, "yeti"],
  [/nutcracker|ballet|music/, "nutcracker"], [/gingerbread|bak|cocoa|candy/, "gingerbread_man"],
  [/snowman|summer|beach/, "snowman"], [/reindeer|run/, "reindeer"], [/santa|elf|grandma/, "santa"],
  [/plant|tree|scandinavian/, "christmas_tree"],
];
function motifFor(prompt: string): string | undefined {
  return MOTIF_KEYWORDS.find(([re]) => re.test(prompt))?.[1];
}

/** Small seeded PRNG so random-mode designs are stable per theme across runs. */
function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) {
    console.error(`Missing ${name}. See README → "Seed the gallery".`);
    process.exit(1);
  }
  return v;
}

// ---------- main ----------

const args = new Set(process.argv.slice(2));
const supabase = createClient(requireEnv("SUPABASE_URL"), requireEnv("SUPABASE_SERVICE_ROLE_KEY"), {
  auth: { persistSession: false },
});
const apiKey = args.has("--random") ? undefined : process.env.ANTHROPIC_API_KEY;
const anthropic = apiKey ? new Anthropic({ apiKey, maxRetries: 1 }) : null;

console.log(anthropic ? `Mode: AI (${MODEL})` : "Mode: random (no AI calls)");

if (args.has("--reset")) {
  const { error } = await supabase.from("sweaters").delete().eq("ip", SEED_IP);
  if (error) throw error;
  console.log("Deleted previously seeded sweaters.");
}

const { data: existing, error: existingErr } = await supabase.from("sweaters").select("name").eq("ip", SEED_IP);
if (existingErr) throw existingErr;
const alreadySeeded = new Set((existing ?? []).map((r) => r.name));

let created = 0, skipped = 0, aiCalls = 0, fallbacks = 0;
const now = Date.now();

for (const [i, theme] of THEMES.entries()) {
  if (alreadySeeded.has(theme.name)) {
    skipped++;
    continue;
  }
  const normalized = normalizePrompt(theme.prompt);
  const hash = await hashPrompt(normalized);
  const rng = mulberry32(parseInt(hash.slice(0, 8), 16));
  let spec: SweaterSpec;

  if (anthropic) {
    const { data: cached } = await supabase.from("prompt_cache").select("spec").eq("prompt_hash", hash).maybeSingle();
    if (cached?.spec) {
      spec = coerceSpec(cached.spec, rng);
    } else {
      let parsed: unknown | null = null;
      try {
        aiCalls++;
        parsed = extractSpecJson(await anthropic.messages.create(buildClaudeRequest(normalized)));
      } catch (err) {
        console.warn(`  AI call failed for "${theme.prompt}":`, err instanceof Error ? err.message : err);
      }
      if (parsed === null) fallbacks++;
      spec = coerceSpec(parsed, rng);
      if (parsed !== null) {
        await supabase.from("prompt_cache").upsert({ prompt_hash: hash, spec });
      }
    }
  } else {
    const base = randomSpec(rng);
    spec = { ...base, center_motif: motifFor(normalized) ?? base.center_motif, text: theme.slogan.slice(0, 20) };
  }

  // Stagger timestamps into the past so real visitors' sweaters appear first.
  const created_at = new Date(now - (i + 1) * 60 * 60 * 1000).toISOString();
  const { error } = await supabase.from("sweaters").insert({
    spec, name: theme.name, comment: theme.comment, ip: SEED_IP, created_at,
  });
  if (error) throw error;
  created++;
  console.log(`  ✓ ${theme.name}`);
}

console.log(`\nDone: ${created} created, ${skipped} already seeded` +
  (anthropic ? `, ${aiCalls} AI calls (${fallbacks} fell back to random)` : "") + ".");
