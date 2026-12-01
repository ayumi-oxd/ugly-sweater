// Body patterns drawn inside the sweater body clip (viewBox 400x460).
// palette: [base, secondary, accent] -> patterns use secondary + accent.

import type { BodyPatternId, SweaterSpec } from "./catalog";

function SnowflakeGrid({ color }: { color: string }) {
  const flakes: React.ReactNode[] = [];
  for (let y = 110; y < 420; y += 44) {
    for (let x = 6; x < 400; x += 44) {
      const ox = (Math.floor((y - 110) / 44) % 2) * 22;
      flakes.push(
        <g key={`${x}-${y}`} transform={`translate(${x + ox} ${y})`} stroke={color} strokeWidth="1.4" fill="none" strokeLinecap="round">
          <line x1="0" y1="-8" x2="0" y2="8" />
          <line x1="-7" y1="-4" x2="7" y2="4" />
          <line x1="-7" y1="4" x2="7" y2="-4" />
          <line x1="0" y1="-8" x2="-2.5" y2="-5" />
          <line x1="0" y1="-8" x2="2.5" y2="-5" />
          <line x1="0" y1="8" x2="-2.5" y2="5" />
          <line x1="0" y1="8" x2="2.5" y2="5" />
        </g>,
      );
    }
  }
  return <g opacity="0.55">{flakes}</g>;
}

function PolkaDots({ color }: { color: string }) {
  const dots: React.ReactNode[] = [];
  for (let y = 110; y < 420; y += 34) {
    for (let x = 9; x < 400; x += 34) {
      const ox = (Math.floor((y - 110) / 34) % 2) * 17;
      dots.push(<circle key={`${x}-${y}`} cx={x + ox} cy={y} r="4.5" fill={color} />);
    }
  }
  return <g opacity="0.6">{dots}</g>;
}

function Stripes({ color }: { color: string }) {
  const bars: React.ReactNode[] = [];
  for (let y = 96; y < 424; y += 26) {
    bars.push(<rect key={y} x="0" y={y} width="400" height="13" fill={color} opacity="0.4" />);
  }
  return <g>{bars}</g>;
}

function Argyle({ secondary, accent }: { secondary: string; accent: string }) {
  const rows: React.ReactNode[] = [];
  const size = 34;
  for (let row = 0, y = 96; y < 430; row++, y += size) {
    for (let col = 0, x = 6; x < 400; col++, x += size) {
      const ox = row % 2 === 0 ? 0 : size / 2;
      rows.push(
        <g key={`${row}-${col}`} transform={`translate(${x + ox} ${y})`}>
          <path d={`M ${size / 2} 0 L ${size} ${size / 2} L ${size / 2} ${size} L 0 ${size / 2} Z`} fill={secondary} opacity="0.45" />
          <path d={`M ${size / 2} 0 L ${size} ${size / 2} L ${size / 2} ${size} L 0 ${size / 2} Z`} fill="none" stroke={accent} strokeWidth="1.1" opacity="0.6" />
        </g>,
      );
    }
  }
  return <g>{rows}</g>;
}

function TinyTrees({ color }: { color: string }) {
  const trees: React.ReactNode[] = [];
  for (let y = 116; y < 420; y += 42) {
    for (let x = 18; x < 400; x += 42) {
      const ox = (Math.floor((y - 116) / 42) % 2) * 21;
      trees.push(
        <g key={`${x}-${y}`} transform={`translate(${x + ox} ${y})`} fill={color} opacity="0.7">
          <path d="M0 8 L-6 -2 L6 -2 Z" />
          <path d="M0 2 L-5 -7 L5 -7 Z" />
          <rect x="-1.2" y="8" width="2.4" height="3" />
        </g>,
      );
    }
  }
  return <g>{trees}</g>;
}

function Hearts({ color }: { color: string }) {
  const hearts: React.ReactNode[] = [];
  for (let y = 120; y < 420; y += 40) {
    for (let x = 24; x < 400; x += 40) {
      const ox = (Math.floor((y - 120) / 40) % 2) * 20;
      hearts.push(
        <path
          key={`${x}-${y}`}
          transform={`translate(${x + ox} ${y}) scale(0.9)`}
          d="M0 4 C -4 -2 -10 -1 -10 4 C -10 9 0 14 0 14 C 0 14 10 9 10 4 C 10 -1 4 -2 0 4 Z"
          fill={color}
          opacity="0.65"
        />,
      );
    }
  }
  return <g>{hearts}</g>;
}

export function BodyPattern({ spec }: { spec: SweaterSpec }) {
  const [, secondary, accent] = spec.palette;
  switch (spec.body_pattern) {
    case "snowflake_grid":
      return <SnowflakeGrid color={secondary} />;
    case "polka_dots":
      return <PolkaDots color={secondary} />;
    case "stripes":
      return <Stripes color={accent} />;
    case "argyle":
      return <Argyle secondary={secondary} accent={accent} />;
    case "tiny_trees":
      return <TinyTrees color={accent} />;
    case "hearts":
      return <Hearts color={accent} />;
    default:
      return null;
  }
}

export const BODY_PATTERN_COMPONENTS: Record<BodyPatternId, (props: { spec: SweaterSpec }) => React.ReactElement | null> = {
  snowflake_grid: BodyPattern,
  polka_dots: BodyPattern,
  stripes: BodyPattern,
  argyle: BodyPattern,
  tiny_trees: BodyPattern,
  hearts: BodyPattern,
};
