import { useEffect, useRef } from 'react';
import { DEFAULT_SETTINGS, SETTINGS_PRESETS, SETTINGS_RANGES, formatSeconds, type GameSettings, type LobbyPublicView, type RoleToggle } from '@tln/shared';
import { RoleToggles } from './RoleToggles';
import { familyOptions, mafiaText, timersOf } from './settingsText';

type Numeric = Exclude<keyof GameSettings, 'familySize' | RoleToggle>;
const ROWS: { key: Numeric; label: string; hint: string }[] = [
  { key: 'familySeconds', label: 'Mafia turn', hint: 'Ends 10 s after the Mafia agree.' },
  { key: 'nightSeconds', label: 'Night turns', hint: 'Doctor, Detective and any other night role share one length, so the screen never gives them away.' },
  { key: 'discussionSeconds', label: 'Discussion', hint: 'Daytime debate.' },
  { key: 'voteSeconds', label: 'Vote and runoff', hint: 'Each voting round.' },
];

const btn = 'border-2 border-gold/70 px-[1.2vw] py-[0.3vw] font-display text-[2vw] leading-tight enabled:hover:bg-gold/20 disabled:opacity-30';

interface StepperProps {
  id: string;
  label: string;
  value: string;
  onDown: () => void;
  onUp: () => void;
  canDown: boolean;
  canUp: boolean;
}

function Stepper({ id, label, value, onDown, onUp, canDown, canUp }: StepperProps) {
  return (
    <div className="flex items-center gap-[0.8vw]">
      <button type="button" aria-label={`Decrease ${label}`} data-testid={`${id}-down`} disabled={!canDown} onClick={onDown} className={btn}>
        −
      </button>
      <output data-testid={`${id}-value`} className="min-w-[10vw] text-center font-display text-[2.2vw] text-gold">
        {value}
      </output>
      <button type="button" aria-label={`Increase ${label}`} data-testid={`${id}-up`} disabled={!canUp} onClick={onUp} className={btn}>
        +
      </button>
    </div>
  );
}

interface PanelProps {
  view: LobbyPublicView;
  onChange: (patch: Partial<GameSettings>) => void;
  onClose: () => void;
}

/** TV-scale settings overlay: presets, one stepper per rule, reset. Changes go straight to the server (lobby only). */
export function GameSettingsPanel({ view, onChange, onClose }: PanelProps) {
  const s = view.settings;
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const options = familyOptions(view.count, view.min);
  const at = Math.max(0, options.indexOf(s.familySize));
  const off = view.locked;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-noir/80 p-[3vw]" data-testid="settings-overlay">
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Game settings"
        data-testid="settings-panel"
        className="panel flex max-h-full w-full max-w-[66vw] flex-col gap-[1.2vw] overflow-hidden p-[2vw]"
      >
        <header className="flex items-baseline justify-between border-b-2 border-gold/50 pb-[0.5vw]">
          <h2 className="font-display text-[2.8vw] text-gold">Game settings</h2>
          <button ref={closeRef} type="button" onClick={onClose} data-testid="settings-close" className={btn}>
            Done
          </button>
        </header>

        <div className="flex flex-wrap items-center gap-[1vw]" role="group" aria-label="Presets">
          {SETTINGS_PRESETS.map((p) => {
            const active = JSON.stringify(timersOf(p.settings)) === JSON.stringify(timersOf(s));
            return (
              <button
                key={p.name}
                type="button"
                disabled={off}
                aria-pressed={active}
                title={p.blurb}
                data-testid={`preset-${p.name.toLowerCase().replace(/\s+/g, '-')}`}
                onClick={() => onChange(timersOf(p.settings))}
                className={`${btn} ${active ? 'bg-gold text-noir' : 'text-cream/80'}`}
              >
                {p.name}
              </button>
            );
          })}
          <button type="button" disabled={off} data-testid="settings-reset" onClick={() => onChange(DEFAULT_SETTINGS)} className={`${btn} ml-auto text-cream/70`}>
            Reset to defaults
          </button>
        </div>

        <ul className="flex min-h-0 flex-col gap-[0.9vw] overflow-y-auto">
          {ROWS.map(({ key, label, hint }) => {
            const r = SETTINGS_RANGES[key];
            const set = (v: number) => onChange({ [key]: Math.min(r.max, Math.max(r.min, v)) });
            return (
              <li key={key} className="flex items-center justify-between gap-[1.5vw]">
                <div>
                  <p className="text-[2vw] leading-tight">{label}</p>
                  <p className="text-[1.4vw] italic text-cream/70">{hint}</p>
                </div>
                <Stepper
                  id={`setting-${key}`}
                  label={label}
                  value={formatSeconds(s[key])}
                  canDown={!off && s[key] > r.min}
                  canUp={!off && s[key] < r.max}
                  onDown={() => set(s[key] - r.step)}
                  onUp={() => set(s[key] + r.step)}
                />
              </li>
            );
          })}
          <li className="flex items-center justify-between gap-[1.5vw]">
            <div>
              <p className="text-[2vw] leading-tight">Mafia</p>
              <p className="text-[1.4vw] italic text-cream/70">Auto is one in four guests. A fixed number never reaches half the table.</p>
            </div>
            <Stepper
              id="setting-familySize"
              label="Mafia"
              value={s.familySize === 'auto' ? 'Auto' : String(s.familySize)}
              canDown={!off && at > 0}
              canUp={!off && at < options.length - 1}
              onDown={() => onChange({ familySize: options[at - 1]! })}
              onUp={() => onChange({ familySize: options[at + 1]! })}
            />
          </li>
          <RoleToggles settings={s} guests={view.count} min={view.min} disabled={off} onChange={onChange} />
        </ul>
        <p data-testid="settings-mafia-effect" className="text-[1.6vw] italic text-cream/80">
          Mafia dealt: {mafiaText(s, view.count, view.min)}.
        </p>
      </section>
    </div>
  );
}
