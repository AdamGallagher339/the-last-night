import type { ReactNode } from 'react';

/**
 * A soft gold pulse and "Your turn" on the acting player's own screen. It wraps the action panels only, so every
 * non-acting phone keeps the identical, unmarked sleep screen. Silent by design: no sound on phones.
 */
export function TurnCue({ children }: { children: ReactNode }) {
  return (
    <div data-testid="turn-cue" className="tln-turn flex w-full flex-1 flex-col gap-3 border-2 border-gold/60 p-3">
      <p className="text-center font-display text-ph-sm uppercase tracking-[0.3em] text-gold">Your turn</p>
      {children}
    </div>
  );
}
