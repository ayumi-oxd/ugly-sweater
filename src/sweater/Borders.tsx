// Top and bottom borders drawn inside the body clip (viewBox 400x460).
// Top band (chest yoke) ~ y 118-130, bottom band ~ y 390-402 (above the hem rib).
// accent = palette[2], secondary = palette[1]

import type { BorderId, SweaterSpec } from "./catalog";

function Zigzag({ y, color }: { y: number; color: string }) {
  const pts: string[] = [];
  for (let i = 0, x = 40; x <= 360; i++, x += 16) {
    pts.push(`${x},${i % 2 === 0 ? y : y + 12}`);
  }
  return <polyline points={pts.join(" ")} fill="none" stroke={color} strokeWidth="3" strokeLinejoin="round" />;
}

function CandyCane({ y, color }: { y: number; color: string }) {
  const items: React.ReactNode[] = [];
  for (let i = 0, x = 48; x < 360; i++, x += 28) {
    const flip = i % 2 === 0 ? 1 : -1;
    items.push(
      <g key={i} transform={`translate(${x} ${y + 6}) scale(${flip} 1)`}>
        <path d="M -8 -6 L -8 6 Q -8 10 -4 10 Q 0 10 0 6" fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" />
        <path d="M 4 -6 L 4 6 Q 4 10 0 10" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.9" />
      </g>,
    );
  }
  return <g>{items}</g>;
}

function PixelSnowflakes({ y, color }: { y: number; color: string }) {
  const items: React.ReactNode[] = [];
  for (let x = 48; x < 360; x += 22) {
    items.push(
      <g key={x} transform={`translate(${x} ${y + 6})`} fill={color}>
        <rect x="-1" y="-5" width="2" height="10" />
        <rect x="-5" y="-1" width="10" height="2" />
        <rect x="-4" y="-4" width="2" height="2" />
        <rect x="2" y="-4" width="2" height="2" />
        <rect x="-4" y="2" width="2" height="2" />
        <rect x="2" y="2" width="2" height="2" />
      </g>,
    );
  }
  return <g opacity="0.9">{items}</g>;
}

function Holly({ y, color }: { y: number; color: string }) {
  const items: React.ReactNode[] = [];
  for (let x = 48; x < 360; x += 40) {
    items.push(
      <g key={x} transform={`translate(${x} ${y + 6})`}>
        <path d="M 0 0 C -10 -8 -10 8 0 0 C 10 -8 10 8 0 0 Z" fill={color} />
        <line x1="0" y1="0" x2="0" y2="3" stroke="rgba(0,0,0,0.25)" strokeWidth="0.8" />
        <circle cx="8" cy="0" r="3" fill="#dc2626" />
        <circle cx="-8" cy="0" r="3" fill="#dc2626" />
      </g>,
    );
  }
  return <g>{items}</g>;
}

function Checkerboard({ y, color }: { y: number; color: string }) {
  const items: React.ReactNode[] = [];
  for (let i = 0, x = 40; x < 360; i++, x += 16) {
    if (i % 2 === 0) items.push(<rect key={x} x={x} y={y} width="16" height="12" fill={color} />);
  }
  return <g opacity="0.85">{items}</g>;
}

function renderBorder(id: BorderId, y: number, color: string): React.ReactNode {
  switch (id) {
    case "zigzag":
      return <Zigzag y={y} color={color} />;
    case "candy_cane":
      return <CandyCane y={y} color={color} />;
    case "pixel_snowflakes":
      return <PixelSnowflakes y={y} color={color} />;
    case "holly":
      return <Holly y={y} color={color} />;
    case "checkerboard":
      return <Checkerboard y={y} color={color} />;
    default:
      return null;
  }
}

export function TopBorder({ spec }: { spec: SweaterSpec }) {
  return <g>{renderBorder(spec.top_border, 118, spec.palette[2])}</g>;
}

export function BottomBorder({ spec }: { spec: SweaterSpec }) {
  return <g>{renderBorder(spec.bottom_border, 390, spec.palette[2])}</g>;
}
