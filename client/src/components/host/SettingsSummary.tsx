import { useState } from 'react';
import type { GameSettings, LobbyPublicView } from '@tln/shared';
import { GameSettingsPanel } from './GameSettingsPanel';
import { extrasText, isDefault, summaryLines } from './settingsText';

/** The lobby's rules line (what the players will get) and the button that opens the settings overlay. */
export function SettingsSummary({ view, onChange, onOpenChange }: { view: LobbyPublicView; onChange: (patch: Partial<GameSettings>) => void; onOpenChange?: (open: boolean) => void }) {
  const [open, setOpenState] = useState(false);
  const setOpen = (v: boolean) => (setOpenState(v), onOpenChange?.(v));
  const [nights, day] = summaryLines(view.settings, view.count, view.min);
  const extras = extrasText(view.settings);
  return (
    <>
      <div data-testid="settings-bar" className="flex items-center justify-between gap-[1.5vw] border-t border-gold/30 pt-[0.6vw]">
        <p data-testid="settings-summary" className="min-w-0 text-[1.5vw] leading-snug text-cream/80">
          <span className="block">{nights}</span>
          <span className="block">{day}</span>
          {extras && (
            <span data-testid="settings-extras" className="block">
              Extra roles: {extras}
            </span>
          )}
        </p>
        <button
          type="button"
          data-testid="settings-open"
          onClick={() => setOpen(true)}
          disabled={view.locked}
          className="shrink-0 border-2 border-gold/60 px-[1.2vw] py-[0.4vw] font-display text-[1.8vw] leading-tight text-gold enabled:hover:bg-gold/20 disabled:opacity-40"
        >
          Game settings{isDefault(view.settings) ? '' : ' •'}
        </button>
      </div>
      {open && <GameSettingsPanel view={view} onChange={onChange} onClose={() => setOpen(false)} />}
    </>
  );
}
