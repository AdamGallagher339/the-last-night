import type { GamePublicView } from '@tln/shared';

/** m:ss for a number of milliseconds (never negative). */
export const clockText = (ms: number): string => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** TV overlay while the host has paused the story. Public data only; shows the frozen time left. */
export function PausedOverlay({ view }: { view: GamePublicView }) {
  if (!view.paused) return null;
  const left = view.endsAt !== null && view.pausedAt !== null ? clockText(view.endsAt - view.pausedAt) : null;
  return (
    <div
      role="status"
      data-testid="paused-overlay"
      className="fixed inset-0 z-40 flex flex-col items-center justify-center gap-[2vw] bg-noir/95 text-center"
    >
      <p className="tv-head tv-glow text-gold">THE STORY IS PAUSED</p>
      {left && (
        <p className="tv-body text-cream/80">
          <span data-testid="paused-remaining" className="font-display text-gold">
            {left}
          </span>{' '}
          remaining
        </p>
      )}
      <p className="tv-small italic text-cream/60">The night will go on when the host says so.</p>
    </div>
  );
}
