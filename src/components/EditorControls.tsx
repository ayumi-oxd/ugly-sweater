// Manual editing controls — change any part of the design without an AI call.

import { useState } from "react";
import {
  BODY_PATTERN_IDS, BODY_PATTERN_LABELS, BORDER_IDS, BORDER_LABELS,
  CENTER_MOTIF_IDS, CENTER_MOTIF_LABELS, EXTRA_IDS, EXTRA_LABELS,
  PALETTE_PRESETS, OXD_COLOR_RANGES, oxdColorName, MAX_TEXT_LEN, type SweaterSpec, type ExtraId,
} from "@/sweater/catalog";

const ROLES = ["Base", "Pattern", "Accent"] as const;

interface Props {
  spec: SweaterSpec;
  onChange: (s: SweaterSpec) => void;
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="m-0 border-0 p-0">
      <legend className="eyebrow mb-3 p-0">{title}</legend>
      {children}
    </fieldset>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" className="chip" aria-pressed={active} onClick={onClick}>
      {children}
    </button>
  );
}

export function EditorControls({ spec, onChange }: Props) {
  const [role, setRole] = useState(0);

  const setColor = (hex: string) => {
    const next = [...spec.palette] as [string, string, string];
    next[role] = hex;
    onChange({ ...spec, palette: next });
  };

  const toggleExtra = (id: ExtraId) => {
    const has = spec.extras.includes(id);
    onChange({ ...spec, extras: has ? spec.extras.filter((e) => e !== id) : [...spec.extras, id] });
  };

  return (
    <div className="flex flex-col gap-8">
      <Group title="Colours">
        <div className="grid grid-cols-4 gap-2">
          {PALETTE_PRESETS.map((p) => {
            const active = spec.palette.every((c, i) => c.toLowerCase() === p.colors[i]);
            return (
              <button
                key={p.name}
                type="button"
                onClick={() => onChange({ ...spec, palette: p.colors })}
                aria-pressed={active}
                className={`flex flex-col items-stretch gap-1 border-2 p-1.5 text-left transition-colors ${
                  active ? "border-space-dark bg-space-lightest" : "border-transparent hover:border-space-light"
                }`}
              >
                <span className="flex h-6 overflow-hidden" aria-hidden="true">
                  {p.colors.map((c, i) => <span key={i} className="flex-1" style={{ background: c }} />)}
                </span>
                <span className="text-xs leading-tight">{p.name}</span>
              </button>
            );
          })}
        </div>

        {/* Pick which part to recolour, then an OXD colour */}
        <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Part to recolour">
          {ROLES.map((label, i) => (
            <button
              key={label}
              type="button"
              className="chip gap-2"
              aria-pressed={role === i}
              onClick={() => setRole(i)}
            >
              <span
                className="inline-block h-4 w-4 border border-space-dark outline outline-1 outline-white"
                style={{ background: spec.palette[i] }}
                aria-hidden="true"
              />
              {label}
            </button>
          ))}
        </div>
        <div className="mt-3 flex flex-col gap-1.5">
          {OXD_COLOR_RANGES.map((r) => (
            <div key={r.range} className="flex items-center gap-1.5">
              <span className="w-24 shrink-0 text-xs font-bold">{r.range}</span>
              {r.colors.map(([, hex]) => {
                const selected = spec.palette[role].toLowerCase() === hex;
                return (
                  <button
                    key={hex}
                    type="button"
                    title={oxdColorName(hex)}
                    aria-label={`${ROLES[role]}: ${oxdColorName(hex)}`}
                    aria-pressed={selected}
                    onClick={() => setColor(hex)}
                    className={`h-7 w-7 border-2 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-space-dark ${
                      selected ? "border-space-dark ring-2 ring-white ring-inset" : "border-space-lighter"
                    }`}
                    style={{ background: hex }}
                  />
                );
              })}
            </div>
          ))}
        </div>
        <p className="mt-2 text-sm text-space-base">
          {ROLES[role]}: {oxdColorName(spec.palette[role]) ?? spec.palette[role]}
        </p>
      </Group>

      <Group title="Centre motif">
        <div className="flex flex-wrap gap-2">
          {CENTER_MOTIF_IDS.map((id) => (
            <Chip key={id} active={spec.center_motif === id} onClick={() => onChange({ ...spec, center_motif: id })}>
              {CENTER_MOTIF_LABELS[id]}
            </Chip>
          ))}
        </div>
      </Group>

      <Group title="Body pattern">
        <div className="flex flex-wrap gap-2">
          {BODY_PATTERN_IDS.map((id) => (
            <Chip key={id} active={spec.body_pattern === id} onClick={() => onChange({ ...spec, body_pattern: id })}>
              {BODY_PATTERN_LABELS[id]}
            </Chip>
          ))}
        </div>
      </Group>

      <Group title="Top border">
        <div className="flex flex-wrap gap-2">
          {BORDER_IDS.map((id) => (
            <Chip key={id} active={spec.top_border === id} onClick={() => onChange({ ...spec, top_border: id })}>
              {BORDER_LABELS[id]}
            </Chip>
          ))}
        </div>
      </Group>

      <Group title="Bottom border">
        <div className="flex flex-wrap gap-2">
          {BORDER_IDS.map((id) => (
            <Chip key={id} active={spec.bottom_border === id} onClick={() => onChange({ ...spec, bottom_border: id })}>
              {BORDER_LABELS[id]}
            </Chip>
          ))}
        </div>
      </Group>

      <Group title="Extras">
        <div className="flex flex-wrap gap-2">
          {EXTRA_IDS.map((id) => (
            <Chip key={id} active={spec.extras.includes(id)} onClick={() => toggleExtra(id)}>
              {EXTRA_LABELS[id]}
            </Chip>
          ))}
        </div>
      </Group>

      <div>
        <label className="eyebrow mb-3 block" htmlFor="chest-text">Text</label>
        <input
          id="chest-text"
          className="input"
          type="text"
          value={spec.text}
          maxLength={MAX_TEXT_LEN}
          onChange={(e) => onChange({ ...spec, text: e.target.value.slice(0, MAX_TEXT_LEN) })}
          placeholder="Add a funny slogan…"
        />
        <p className="mt-1 text-right text-sm text-space-base">{spec.text.length}/{MAX_TEXT_LEN}</p>
      </div>
    </div>
  );
}
