import type { GamePublicView } from '@tln/shared';

/** The Mayor's reveal is public by design: a small plaque on the TV for the rest of the day. Nothing else is shown. */
export function MayorBanner({ view }: { view: GamePublicView }) {
  if (!view.revealedMayorId || view.phase === 'gameOver') return null;
  const mayor = view.players.find((p) => p.id === view.revealedMayorId);
  if (!mayor) return null;
  return (
    <p
      data-testid="mayor-banner"
      className="pointer-events-none absolute left-[2vw] top-[2vw] z-30 border-2 border-gold/70 bg-noir/80 px-[1.4vw] py-[0.6vw] font-display text-[1.8vw] text-gold"
    >
      Mayor {mayor.name}{mayor.alive ? '' : ' (fallen)'}: vote counts double
    </p>
  );
}
