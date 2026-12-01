// Composes the full sweater SVG from a SweaterSpec — deterministic.
// Same spec always renders the same sweater (no Math.random in render path).

import type { SweaterSpec } from "./catalog";
import { SweaterBase, VIEW_W } from "./SweaterBase";
import { BodyPattern } from "./BodyPattern";
import { CenterMotif } from "./CenterMotif";
import { TopBorder, BottomBorder } from "./Borders";
import { Extras } from "./Extras";

// Widest banner that still sits inside the torso (viewBox units).
const MAX_BANNER_W = 190;
const PAD_X = 10;
const TEXT_Y = 320; // right under the centre motif (motif spans roughly y 162-300)

/** Black or white, whichever reads better on the given #rrggbb background. */
function readableTextColor(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#000000" : "#ffffff";
}

function ChestText({ spec }: { spec: SweaterSpec }) {
  if (!spec.text) return null;
  const accent = spec.palette[2];
  const text = spec.text.slice(0, 20);
  const fontSize = text.length > 14 ? 20 : text.length > 9 ? 24 : 30;
  // Rough width of bold Source Sans at this size; long slogans get squeezed to fit.
  const estTextW = text.length * fontSize * 0.6;
  const textW = Math.min(estTextW, MAX_BANNER_W - PAD_X * 2);
  const bannerW = textW + PAD_X * 2;
  const bannerH = fontSize + 10;
  return (
    <g>
      {/* text banner background */}
      <rect
        x={VIEW_W / 2 - bannerW / 2}
        y={TEXT_Y}
        width={bannerW}
        height={bannerH}
        rx={bannerH / 2}
        fill={accent}
        opacity="0.92"
      />
      <text
        x={VIEW_W / 2}
        y={TEXT_Y + bannerH / 2}
        textAnchor="middle"
        dominantBaseline="central"
        fontFamily="var(--font-sans), system-ui, sans-serif"
        fontWeight="700"
        fontSize={fontSize}
        fill={readableTextColor(accent)}
        {...(estTextW > textW ? { textLength: textW, lengthAdjust: "spacingAndGlyphs" } : {})}
      >
        {text}
      </text>
    </g>
  );
}

export function Sweater({ spec, className }: { spec: SweaterSpec; className?: string }) {
  return (
    <div className={className} style={{ aspectRatio: "400 / 460" }}>
      <SweaterBase spec={spec}>
        <BodyPattern spec={spec} />
        <TopBorder spec={spec} />
        <BottomBorder spec={spec} />
        <CenterMotif spec={spec} />
        <Extras spec={spec} />
        {/* drawn last so extras like tinsel don't cover the slogan */}
        <ChestText spec={spec} />
      </SweaterBase>
    </div>
  );
}
