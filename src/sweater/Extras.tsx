// Extras drawn on top of the sweater (pompoms on neckline, bells, tinsel, blinking lights).
// accent = palette[2], secondary = palette[1]

import type { ExtraId, SweaterSpec } from "./catalog";

function Pompoms({ color }: { color: string }) {
  const pts = [
    [166, 84], [200, 98], [234, 84],
    [46, 360], [354, 360], [110, 422], [290, 422],
  ];
  return (
    <g>
      {pts.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="7" fill={color} />
          <circle cx={x - 2} cy={y - 2} r="2.5" fill="#fff" opacity="0.7" />
        </g>
      ))}
    </g>
  );
}

function Bells({ color }: { color: string }) {
  const pts = [[166, 86], [200, 100], [234, 86], [46, 366], [354, 366]];
  return (
    <g>
      {pts.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <path d="M -6 4 Q -6 -8 0 -8 Q 6 -8 6 4 L 8 6 L -8 6 Z" fill={color} />
          <circle cx="0" cy="7" r="2" fill="#92400e" />
          <line x1="0" y1="-9" x2="0" y2="-12" stroke="#92400e" strokeWidth="1.4" />
        </g>
      ))}
    </g>
  );
}

function Tinsel({ color }: { color: string }) {
  // wavy garlands across the chest
  return (
    <g stroke={color} strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.9">
      <path d="M 96 120 Q 140 108 180 120 T 300 120" />
      <path d="M 92 150 Q 140 138 188 150 T 304 150" />
      <path d="M 92 320 Q 140 308 188 320 T 304 320" />
      <path d="M 96 360 Q 140 348 180 360 T 300 360" />
      {Array.from({ length: 14 }).map((_, i) => (
        <circle key={i} cx={100 + i * 18} cy={118 + (i % 2) * 2} r="1.6" fill={color} stroke="none" />
      ))}
    </g>
  );
}

function BlinkingLights({ color }: { color: string }) {
  // lights along the neckline + cuffs + hem + sleeves, two phases via opacity animation
  const lights = [
    [166, 84], [200, 96], [234, 84],
    [48, 348], [352, 348],
    [110, 418], [200, 420], [290, 418],
    [56, 250], [344, 250],
    [140, 120], [260, 120], [140, 380], [260, 380],
  ];
  return (
    <g>
      {lights.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="3.4" fill={i % 2 === 0 ? color : "#fef08a"}>
            <animate attributeName="opacity" values="1;0.25;1" dur="1.4s" begin={`${(i % 4) * 0.35}s`} repeatCount="indefinite" />
          </circle>
          <circle cx={x} cy={y} r="1.2" fill="#fff" opacity="0.85" />
        </g>
      ))}
    </g>
  );
}

export function Extras({ spec }: { spec: SweaterSpec }) {
  const accent = spec.palette[2];
  const sec = spec.palette[1];
  return (
    <g>
      {spec.extras.includes("pompoms") && <Pompoms color={accent} />}
      {spec.extras.includes("bells") && <Bells color={sec} />}
      {spec.extras.includes("tinsel") && <Tinsel color={sec} />}
      {spec.extras.includes("blinking_lights") && <BlinkingLights color={accent} />}
    </g>
  );
}

export const EXTRA_COMPONENTS: Record<ExtraId, (p: { spec: SweaterSpec }) => React.ReactElement> = {
  pompoms: Extras,
  bells: Extras,
  tinsel: Extras,
  blinking_lights: Extras,
};
