import { useState } from 'react';
import type { Difficulty, GameSettings } from '@tln/shared';
import { HowToSheet } from './HowToSheet';

/** "How to play" text link; opens the rules sheet. Only public settings go in, so it is safe in every phase. */
export function HowToLink({ settings, difficulty }: { settings: GameSettings; difficulty: Difficulty }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" data-testid="howto-link" onClick={() => setOpen(true)} className="min-h-[48px] self-center px-4 text-ph-sm italic text-cream/70 underline">
        How to play
      </button>
      {open && <HowToSheet settings={settings} difficulty={difficulty} onClose={() => setOpen(false)} />}
    </>
  );
}
