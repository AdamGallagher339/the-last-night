import { useState } from 'react';
import type { MayorPrivate } from '@tln/shared';
import type { PlayerActions } from '../../hooks/usePlayerGame';

/** The Mayor's one-time reveal. Two taps (it is public and cannot be undone), then a quiet reminder. */
export function MayorReveal({ mayor, actions }: { mayor: MayorPrivate; actions: PlayerActions }) {
  const [armed, setArmed] = useState(false);
  if (mayor.revealed) {
    return (
      <p data-testid="mayor-revealed" className="mt-3 w-full border border-gold/40 bg-charcoal/80 p-3 text-center text-ph-sm italic text-gold">
        The town knows you are the Mayor. Your vote counts double.
      </p>
    );
  }
  if (!mayor.canReveal) return null;
  return (
    <div className="mt-3 flex w-full flex-col gap-2">
      <button
        type="button"
        data-testid="mayor-reveal"
        onClick={() => (armed ? actions.revealMayor() : setArmed(true))}
        className="w-full border-2 border-gold bg-burgundy p-3 font-display text-ph-md text-cream"
      >
        {armed ? 'Tap again: reveal to everyone' : 'Reveal yourself as Mayor'}
      </button>
      {armed && (
        <button type="button" onClick={() => setArmed(false)} className="text-ph-sm italic text-cream/70">
          Not yet
        </button>
      )}
    </div>
  );
}
