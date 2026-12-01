// Center motifs — drawn centered around (200, 240), roughly 130x130 area.
// accent = spec.palette[2], secondary = spec.palette[1]
// Each motif is a function component returning SVG groups.

import type { CenterMotifId, SweaterSpec } from "./catalog";

interface MotifProps {
  spec: SweaterSpec;
}

const cx = 200;
const cy = 240;

function Reindeer({ spec }: MotifProps) {
  const accent = spec.palette[2];
  const sec = spec.palette[1];
  return (
    <g transform={`translate(${cx} ${cy})`}>
      {/* antlers */}
      <path d="M -22 -40 C -34 -54 -34 -64 -28 -70 M -22 -40 C -18 -52 -16 -60 -10 -64 M 22 -40 C 34 -54 34 -64 28 -70 M 22 -40 C 18 -52 16 -60 10 -64" stroke={accent} strokeWidth="3" fill="none" strokeLinecap="round" />
      {/* head */}
      <ellipse cx="0" cy="-18" rx="24" ry="30" fill="#6b3b1f" />
      {/* ears */}
      <ellipse cx="-22" cy="-20" rx="7" ry="11" fill="#6b3b1f" transform="rotate(-30 -22 -20)" />
      <ellipse cx="22" cy="-20" rx="7" ry="11" fill="#6b3b1f" transform="rotate(30 22 -20)" />
      {/* nose */}
      <circle cx="0" cy="0" r="8" fill={accent} />
      {/* eyes */}
      <circle cx="-9" cy="-24" r="3" fill="#fff" />
      <circle cx="9" cy="-24" r="3" fill="#fff" />
      <circle cx="-9" cy="-23" r="1.5" fill="#1a1a1a" />
      <circle cx="9" cy="-23" r="1.5" fill="#1a1a1a" />
      {/* body hint */}
      <ellipse cx="0" cy="48" rx="34" ry="24" fill="#6b3b1f" />
      {/* scarf */}
      <rect x="-26" y="30" width="52" height="8" fill={sec} />
      <path d="M 16 34 L 28 50 L 24 52 L 14 38 Z" fill={sec} />
    </g>
  );
}

function Santa({ spec }: MotifProps) {
  const accent = spec.palette[2];
  const sec = spec.palette[1];
  return (
    <g transform={`translate(${cx} ${cy})`}>
      {/* hat */}
      <path d="M -26 -52 Q 0 -76 26 -52 L 22 -32 L -22 -32 Z" fill={accent} />
      <rect x="-24" y="-34" width="48" height="8" rx="4" fill="#fff" />
      <circle cx="26" cy="-52" r="6" fill="#fff" />
      {/* face */}
      <circle cx="0" cy="-14" r="22" fill="#f1c27d" />
      {/* beard */}
      <path d="M -20 -10 Q -16 16 0 20 Q 16 16 20 -10 Q 12 6 0 6 Q -12 6 -20 -10 Z" fill="#fff" />
      {/* eyes */}
      <circle cx="-8" cy="-16" r="2.4" fill="#1a1a1a" />
      <circle cx="8" cy="-16" r="2.4" fill="#1a1a1a" />
      {/* nose */}
      <circle cx="0" cy="-6" r="3.5" fill="#e0a96d" />
      {/* body / coat */}
      <ellipse cx="0" cy="46" rx="30" ry="24" fill={accent} />
      <rect x="-6" y="34" width="12" height="14" fill={sec} />
      {/* belt */}
      <rect x="-22" y="52" width="44" height="6" fill="#1a1a1a" />
      <rect x="-4" y="52" width="8" height="6" fill={sec} />
    </g>
  );
}

function Snowman({ spec }: MotifProps) {
  const accent = spec.palette[2];
  const sec = spec.palette[1];
  return (
    <g transform={`translate(${cx} ${cy})`}>
      {/* hat */}
      <rect x="-22" y="-58" width="44" height="6" fill="#1a1a1a" />
      <rect x="-14" y="-78" width="28" height="22" fill="#1a1a1a" />
      {/* head */}
      <circle cx="0" cy="-30" r="18" fill="#fff" />
      {/* eyes */}
      <circle cx="-6" cy="-34" r="2" fill="#1a1a1a" />
      <circle cx="6" cy="-34" r="2" fill="#1a1a1a" />
      {/* nose */}
      <path d="M 0 -28 L 14 -24 L 0 -22 Z" fill="#f97316" />
      {/* scarf */}
      <rect x="-20" y="-16" width="40" height="7" fill={accent} />
      <path d="M 14 -12 L 24 6 L 20 8 L 10 -8 Z" fill={accent} />
      {/* body */}
      <circle cx="0" cy="18" r="26" fill="#fff" />
      {/* buttons */}
      <circle cx="0" cy="8" r="3" fill={sec} />
      <circle cx="0" cy="18" r="3" fill={sec} />
      <circle cx="0" cy="28" r="3" fill={sec} />
      {/* arms */}
      <line x1="-26" y1="10" x2="-48" y2="-4" stroke="#6b3b1f" strokeWidth="3" strokeLinecap="round" />
      <line x1="26" y1="10" x2="48" y2="-4" stroke="#6b3b1f" strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

function ChristmasTree({ spec }: MotifProps) {
  const accent = spec.palette[2];
  const sec = spec.palette[1];
  return (
    <g transform={`translate(${cx} ${cy})`}>
      {/* star */}
      <path d="M 0 -60 L 5 -48 L 18 -46 L 8 -38 L 11 -26 L 0 -32 L -11 -26 L -8 -38 L -18 -46 L -5 -48 Z" fill={accent} />
      {/* tree tiers */}
      <path d="M -34 -24 L 0 -50 L 34 -24 Z" fill="#15803d" />
      <path d="M -40 -2 L 0 -30 L 40 -2 Z" fill="#166534" />
      <path d="M -46 22 L 0 -8 L 46 22 Z" fill="#14532d" />
      {/* trunk */}
      <rect x="-7" y="22" width="14" height="16" fill="#6b3b1f" />
      {/* ornaments */}
      <circle cx="-16" cy="-16" r="3.5" fill={sec} />
      <circle cx="14" cy="-12" r="3.5" fill={accent} />
      <circle cx="-22" cy="8" r="3.5" fill={accent} />
      <circle cx="20" cy="12" r="3.5" fill={sec} />
      <circle cx="0" cy="14" r="3.5" fill={sec} />
      {/* tinsel */}
      <path d="M -30 -20 Q 0 -14 30 -20" stroke={sec} strokeWidth="1.6" fill="none" opacity="0.8" />
      <path d="M -36 4 Q 0 12 36 4" stroke={accent} strokeWidth="1.6" fill="none" opacity="0.8" />
    </g>
  );
}

function CatSantaHat({ spec }: MotifProps) {
  const accent = spec.palette[2];
  const sec = spec.palette[1];
  return (
    <g transform={`translate(${cx} ${cy})`}>
      {/* ears */}
      <path d="M -26 -34 L -18 -52 L -10 -34 Z" fill="#3f3f46" />
      <path d="M 10 -34 L 18 -52 L 26 -34 Z" fill="#3f3f46" />
      {/* head */}
      <ellipse cx="0" cy="-18" rx="26" ry="24" fill="#52525b" />
      {/* santa hat */}
      <path d="M -24 -38 Q 0 -64 24 -38 L 18 -26 L -18 -26 Z" fill={accent} />
      <rect x="-22" y="-28" width="44" height="7" rx="3.5" fill="#fff" />
      <circle cx="24" cy="-38" r="5" fill="#fff" />
      {/* eyes */}
      <ellipse cx="-9" cy="-16" rx="4" ry="6" fill="#fef08a" />
      <ellipse cx="9" cy="-16" rx="4" ry="6" fill="#fef08a" />
      <ellipse cx="-9" cy="-16" rx="1.6" ry="4" fill="#1a1a1a" />
      <ellipse cx="9" cy="-16" rx="1.6" ry="4" fill="#1a1a1a" />
      {/* nose + whiskers */}
      <path d="M -4 -6 L 4 -6 L 0 -1 Z" fill="#fb7185" />
      <line x1="-14" y1="-4" x2="-32" y2="-7" stroke="#fff" strokeWidth="1" />
      <line x1="-14" y1="0" x2="-32" y2="0" stroke="#fff" strokeWidth="1" />
      <line x1="14" y1="-4" x2="32" y2="-7" stroke="#fff" strokeWidth="1" />
      <line x1="14" y1="0" x2="32" y2="0" stroke="#fff" strokeWidth="1" />
      {/* body */}
      <ellipse cx="0" cy="34" rx="30" ry="22" fill="#52525b" />
      {/* bow tie */}
      <path d="M -12 18 L -2 22 L -12 26 Z M 12 18 L 2 22 L 12 26 Z" fill={sec} />
      <circle cx="0" cy="22" r="2.5" fill={sec} />
    </g>
  );
}

function GingerbreadMan({ spec }: MotifProps) {
  const accent = spec.palette[2];
  const sec = spec.palette[1];
  return (
    <g transform={`translate(${cx} ${cy})`}>
      {/* head */}
      <circle cx="0" cy="-34" r="18" fill="#c2703b" />
      {/* body */}
      <rect x="-18" y="-16" width="36" height="30" rx="6" fill="#c2703b" />
      {/* arms */}
      <path d="M -18 -12 L -40 -28 L -36 -34 L -14 -20 Z" fill="#c2703b" />
      <path d="M 18 -12 L 40 -28 L 36 -34 L 14 -20 Z" fill="#c2703b" />
      {/* legs */}
      <path d="M -10 14 L -16 44 L -8 46 L -4 16 Z" fill="#c2703b" />
      <path d="M 10 14 L 16 44 L 8 46 L 4 16 Z" fill="#c2703b" />
      {/* icing smile */}
      <path d="M -8 -34 Q 0 -28 8 -34" stroke="#fff" strokeWidth="1.6" fill="none" />
      {/* eyes */}
      <circle cx="-6" cy="-38" r="2" fill="#1a1a1a" />
      <circle cx="6" cy="-38" r="2" fill="#1a1a1a" />
      {/* buttons */}
      <circle cx="0" cy="-6" r="3" fill={accent} />
      <circle cx="0" cy="6" r="3" fill={sec} />
      {/* icing cuffs */}
      <path d="M -36 -32 L -40 -30 L -38 -26" stroke="#fff" strokeWidth="1.6" fill="none" />
      <path d="M 36 -32 L 40 -30 L 38 -26" stroke="#fff" strokeWidth="1.6" fill="none" />
    </g>
  );
}

function Penguin({ spec }: MotifProps) {
  const accent = spec.palette[2];
  const sec = spec.palette[1];
  return (
    <g transform={`translate(${cx} ${cy})`}>
      {/* body */}
      <ellipse cx="0" cy="0" rx="30" ry="44" fill="#1a1a1a" />
      {/* belly */}
      <ellipse cx="0" cy="4" rx="18" ry="30" fill="#fff" />
      {/* santa hat */}
      <path d="M -20 -38 Q 0 -60 20 -38 L 16 -28 L -16 -28 Z" fill={accent} />
      <rect x="-18" y="-30" width="36" height="6" rx="3" fill="#fff" />
      {/* eyes */}
      <circle cx="-7" cy="-22" r="3" fill="#fff" />
      <circle cx="7" cy="-22" r="3" fill="#fff" />
      <circle cx="-7" cy="-22" r="1.5" fill="#1a1a1a" />
      <circle cx="7" cy="-22" r="1.5" fill="#1a1a1a" />
      {/* beak */}
      <path d="M -4 -14 L 4 -14 L 0 -8 Z" fill="#f97316" />
      {/* wings */}
      <path d="M -28 -4 Q -44 10 -36 30 L -28 22 Z" fill="#1a1a1a" />
      <path d="M 28 -4 Q 44 10 36 30 L 28 22 Z" fill="#1a1a1a" />
      {/* feet */}
      <path d="M -10 42 L -16 50 L -4 50 Z" fill={sec} />
      <path d="M 10 42 L 16 50 L 4 50 Z" fill={sec} />
      {/* scarf */}
      <rect x="-22" y="-10" width="44" height="6" fill={sec} />
    </g>
  );
}

function Llama({ spec }: MotifProps) {
  const accent = spec.palette[2];
  const sec = spec.palette[1];
  return (
    <g transform={`translate(${cx} ${cy})`}>
      {/* ears */}
      <path d="M -14 -44 L -10 -58 L -6 -44 Z" fill="#d6c5a8" />
      <path d="M 6 -44 L 10 -58 L 14 -44 Z" fill="#d6c5a8" />
      {/* head */}
      <ellipse cx="0" cy="-30" rx="16" ry="20" fill="#e8d9bd" />
      {/* eyes */}
      <circle cx="-6" cy="-32" r="2.4" fill="#1a1a1a" />
      <circle cx="6" cy="-32" r="2.4" fill="#1a1a1a" />
      {/* snout */}
      <ellipse cx="0" cy="-22" rx="7" ry="5" fill="#d6c5a8" />
      {/* body */}
      <ellipse cx="0" cy="28" rx="34" ry="26" fill="#e8d9bd" />
      {/* legs */}
      <rect x="-22" y="46" width="7" height="20" fill="#d6c5a8" />
      <rect x="15" y="46" width="7" height="20" fill="#d6c5a8" />
      {/* santa hat */}
      <path d="M -16 -50 Q 0 -68 16 -50 L 12 -40 L -12 -40 Z" fill={accent} />
      <circle cx="16" cy="-50" r="4" fill="#fff" />
      {/* scarf */}
      <rect x="-22" y="0" width="44" height="7" fill={sec} />
      {/* tinsel dots */}
      <circle cx="-14" cy="22" r="2.5" fill={accent} />
      <circle cx="14" cy="30" r="2.5" fill={accent} />
      <circle cx="0" cy="36" r="2.5" fill={accent} />
    </g>
  );
}

function DinoAntlers({ spec }: MotifProps) {
  const accent = spec.palette[2];
  const sec = spec.palette[1];
  return (
    <g transform={`translate(${cx} ${cy})`}>
      {/* antlers (christmas-y) */}
      <path d="M -16 -40 C -28 -54 -30 -62 -22 -68 M -16 -40 C -12 -50 -8 -58 -2 -60 M 16 -40 C 28 -54 30 -62 22 -68 M 16 -40 C 12 -50 8 -58 2 -60" stroke={sec} strokeWidth="3" fill="none" strokeLinecap="round" />
      {/* head */}
      <path d="M -26 -30 Q -30 0 -10 18 L 10 18 Q 30 0 26 -30 Q 0 -42 -26 -30 Z" fill="#22c55e" />
      {/* back plates */}
      <path d="M 14 -20 L 22 -6 L 14 -6 Z" fill="#16a34a" />
      <path d="M 14 0 L 26 16 L 14 16 Z" fill="#16a34a" />
      {/* eye */}
      <circle cx="-6" cy="-14" r="4" fill="#fff" />
      <circle cx="-6" cy="-13" r="2" fill="#1a1a1a" />
      {/* nostril */}
      <circle cx="-18" cy="6" r="2" fill="#14532d" />
      {/* mouth */}
      <path d="M -22 12 Q -8 18 6 12" stroke="#14532d" strokeWidth="1.6" fill="none" />
      {/* santa hat tip */}
      <circle cx="0" cy="-58" r="5" fill={accent} />
      {/* body */}
      <ellipse cx="0" cy="46" rx="30" ry="18" fill="#22c55e" />
    </g>
  );
}

function PizzaTinsel({ spec }: MotifProps) {
  const accent = spec.palette[2];
  const sec = spec.palette[1];
  return (
    <g transform={`translate(${cx} ${cy})`}>
      {/* crust */}
      <circle cx="0" cy="0" r="42" fill="#d97706" />
      {/* cheese */}
      <circle cx="0" cy="0" r="34" fill="#fbbf24" />
      {/* slice cut lines */}
      <line x1="0" y1="-34" x2="0" y2="34" stroke="#d97706" strokeWidth="1.6" opacity="0.6" />
      <line x1="-34" y1="0" x2="34" y2="0" stroke="#d97706" strokeWidth="1.6" opacity="0.6" />
      <line x1="-24" y1="-24" x2="24" y2="24" stroke="#d97706" strokeWidth="1.6" opacity="0.6" />
      <line x1="24" y1="-24" x2="-24" y2="24" stroke="#d97706" strokeWidth="1.6" opacity="0.6" />
      {/* pepperoni */}
      <circle cx="-12" cy="-10" r="6" fill={accent} />
      <circle cx="14" cy="-6" r="6" fill={accent} />
      <circle cx="-6" cy="14" r="6" fill={accent} />
      <circle cx="16" cy="16" r="5" fill={accent} />
      {/* tinsel ring */}
      <g opacity="0.95">
        {Array.from({ length: 16 }).map((_, i) => {
          const a = (i / 16) * Math.PI * 2;
          return <circle key={i} cx={Math.cos(a) * 42} cy={Math.sin(a) * 42} r="2.4" fill={sec} />;
        })}
      </g>
      {/* holly on top */}
      <path d="M -6 -38 L 0 -46 L 6 -38 Z" fill="#15803d" />
      <circle cx="0" cy="-40" r="2.5" fill={accent} />
    </g>
  );
}

function Yeti({ spec }: MotifProps) {
  const accent = spec.palette[2];
  const sec = spec.palette[1];
  return (
    <g transform={`translate(${cx} ${cy})`}>
      {/* horns */}
      <path d="M -24 -40 L -32 -58 L -20 -50 Z" fill="#fef3c7" />
      <path d="M 24 -40 L 32 -58 L 20 -50 Z" fill="#fef3c7" />
      {/* head */}
      <circle cx="0" cy="-18" r="24" fill="#cbd5e1" />
      {/* face fur */}
      <circle cx="0" cy="-10" r="16" fill="#fff" />
      {/* eyes */}
      <circle cx="-8" cy="-18" r="3" fill="#1e293b" />
      <circle cx="8" cy="-18" r="3" fill="#1e293b" />
      {/* mouth */}
      <path d="M -6 -6 Q 0 0 6 -6" stroke="#1e293b" strokeWidth="1.6" fill="none" />
      {/* body */}
      <ellipse cx="0" cy="36" rx="32" ry="24" fill="#cbd5e1" />
      {/* chest patch */}
      <ellipse cx="0" cy="32" rx="18" ry="16" fill="#fff" />
      {/* scarf */}
      <rect x="-24" y="2" width="48" height="7" fill={accent} />
      <path d="M 18 6 L 28 22 L 24 24 L 14 8 Z" fill={accent} />
      {/* tinsel dot */}
      <circle cx="0" cy="30" r="2.5" fill={sec} />
    </g>
  );
}

function Nutcracker({ spec }: MotifProps) {
  const accent = spec.palette[2];
  const sec = spec.palette[1];
  return (
    <g transform={`translate(${cx} ${cy})`}>
      {/* hat */}
      <rect x="-18" y="-56" width="36" height="14" fill="#1a1a1a" />
      <rect x="-24" y="-44" width="48" height="6" fill={accent} />
      {/* face */}
      <rect x="-16" y="-40" width="32" height="28" rx="4" fill="#e8c39e" />
      {/* hair + sideburns */}
      <rect x="-18" y="-40" width="4" height="22" fill="#fff" />
      <rect x="14" y="-40" width="4" height="22" fill="#fff" />
      {/* eyes */}
      <circle cx="-6" cy="-28" r="2.5" fill="#1a1a1a" />
      <circle cx="6" cy="-28" r="2.5" fill="#1a1a1a" />
      {/* teeth/mouth */}
      <rect x="-8" y="-18" width="16" height="6" fill="#fff" stroke="#1a1a1a" strokeWidth="1" />
      <line x1="0" y1="-18" x2="0" y2="-12" stroke="#1a1a1a" strokeWidth="1" />
      {/* uniform body */}
      <rect x="-20" y="-12" width="40" height="40" rx="4" fill={accent} />
      {/* buttons */}
      <circle cx="0" cy="-2" r="2.5" fill={sec} />
      <circle cx="0" cy="8" r="2.5" fill={sec} />
      <circle cx="0" cy="18" r="2.5" fill={sec} />
      {/* belt */}
      <rect x="-20" y="24" width="40" height="5" fill="#1a1a1a" />
      <rect x="-4" y="24" width="8" height="5" fill={sec} />
      {/* legs */}
      <rect x="-14" y="32" width="10" height="14" fill="#1a1a1a" />
      <rect x="4" y="32" width="10" height="14" fill="#1a1a1a" />
    </g>
  );
}

export const CENTER_MOTIF_COMPONENTS: Record<CenterMotifId, (p: MotifProps) => React.ReactElement> = {
  reindeer: Reindeer,
  santa: Santa,
  snowman: Snowman,
  christmas_tree: ChristmasTree,
  cat_santa_hat: CatSantaHat,
  gingerbread_man: GingerbreadMan,
  penguin: Penguin,
  llama: Llama,
  dino_antlers: DinoAntlers,
  pizza_tinsel: PizzaTinsel,
  yeti: Yeti,
  nutcracker: Nutcracker,
};

export function CenterMotif({ spec }: { spec: SweaterSpec }) {
  const Motif = CENTER_MOTIF_COMPONENTS[spec.center_motif];
  return <Motif spec={spec} />;
}
