// The sweater base SVG shape, drawn in a 400x460 viewBox.
// palette: [base, secondary, accent]
// Children (pattern, motif, borders, text, extras) render inside this SVG.

import { useId } from "react";
import type { SweaterSpec } from "./catalog";

const VIEW_W = 400;
const VIEW_H = 460;

// Sweater body path — long-sleeve crew-neck pullover.
// Neckline dips to y≈94 at the centre; sleeves run down to cuffs at y≈335-360;
// torso spans x 100-300 down to the hem at y 424.
const BODY_PATH = `
M 160 76
Q 200 112 240 76
L 292 90
C 318 96 334 112 342 138
L 372 352
L 336 360
L 300 182
L 300 410
C 300 420 296 424 290 424
L 110 424
C 104 424 100 420 100 410
L 100 182
L 64 360
L 28 352
L 58 138
C 66 112 82 96 108 90
Z
`;

// Inside of the back neck, visible through the round neckline.
const NECK_INSIDE_PATH = `
M 160 76
Q 200 112 240 76
Q 200 84 160 76
Z
`;

// Front neckline rib (stroked along the neckline curve).
const NECK_RIB_PATH = "M 160 76 Q 200 112 240 76";

// Ribbed cuffs and hem.
const LEFT_CUFF_PATH = "M 30.5 334 L 68.5 338 L 64 360 L 28 352 Z";
const RIGHT_CUFF_PATH = "M 369.5 334 L 331.5 338 L 336 360 L 372 352 Z";
const HEM_PATH = "M 100 406 L 300 406 L 300 410 C 300 420 296 424 290 424 L 110 424 C 104 424 100 420 100 410 Z";

export function SweaterBase({
  spec,
  children,
}: {
  spec: SweaterSpec;
  children?: React.ReactNode;
}) {
  const [base, ,] = spec.palette;
  // SVG ids are document-global: give each sweater its own, otherwise every
  // sweater on the page reuses the first one's clip path and knit colour.
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const clipId = `bodyClip-${uid}`;
  const knitId = `knitTexture-${uid}`;
  return (
    <svg
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-full"
      shapeRendering="geometricPrecision"
      aria-label={`Ugly sweater: ${spec.center_motif}`}
    >
      <defs>
        <clipPath id={clipId}>
          <path d={BODY_PATH} />
        </clipPath>
        {/* subtle knit texture */}
        <pattern id={knitId} x="0" y="0" width="6" height="6" patternUnits="userSpaceOnUse">
          <rect width="6" height="6" fill={base} />
          <path d="M0 3 L3 0 L6 3 M0 3 L3 6 L6 3" stroke="rgba(0,0,0,0.07)" strokeWidth="0.8" fill="none" />
        </pattern>
      </defs>

      {/* drop shadow */}
      <path d={BODY_PATH} transform="translate(3 4)" fill="rgba(0,0,0,0.18)" />

      {/* body fill with knit */}
      <path d={BODY_PATH} fill={base} />
      <path d={BODY_PATH} fill={`url(#${knitId})`} />

      {/* pattern + motif + borders clipped to the body */}
      <g clipPath={`url(#${clipId})`}>{children}</g>

      {/* ribbed cuffs + hem (slightly darker than the body) */}
      {[LEFT_CUFF_PATH, RIGHT_CUFF_PATH, HEM_PATH].map((d) => (
        <g key={d}>
          <path d={d} fill={base} />
          <path d={d} fill="rgba(0,0,0,0.14)" />
        </g>
      ))}

      {/* round neckline: inside of the back neck + front rib */}
      <path d={NECK_INSIDE_PATH} fill={base} />
      <path d={NECK_INSIDE_PATH} fill="rgba(0,0,0,0.35)" />
      <path d={NECK_RIB_PATH} fill="none" stroke={base} strokeWidth="9" strokeLinecap="round" />
      <path d={NECK_RIB_PATH} fill="none" stroke="rgba(0,0,0,0.14)" strokeWidth="9" strokeLinecap="round" />
      <path d={NECK_RIB_PATH} fill="none" stroke="rgba(0,0,0,0.25)" strokeWidth="1.5" transform="translate(0 4.5)" />

      {/* body outline */}
      <path d={BODY_PATH} fill="none" stroke="rgba(0,0,0,0.18)" strokeWidth="2" />
    </svg>
  );
}

export { VIEW_W, VIEW_H, BODY_PATH };
