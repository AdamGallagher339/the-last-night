import type { GamePublicView } from '@tln/shared';
import { formatClock } from './Countdown';

/**
 * Phone overlay while the host has paused. It dims the screen but lets taps through (`pointer-events-none`), so a
 * player can still open "My role"; game actions are refused by the server while paused.
 */
export function PausedBanner({ pub }: { pub: GamePublicView }) {
  const left = pub.endsAt !== null && pub.pausedAt !== null ? Math.max(0, Math.ceil((pub.endsAt - pub.pausedAt) / 1000)) : null;
  return (
    <div
      role="status"
      data-testid="paused-overlay"
      className="tln-fadein pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-noir/95 px-6 text-center"
    >
      <p className="font-display text-ph-xl text-gold">THE STORY IS PAUSED</p>
      {left !== null && <p className="text-ph-md text-cream/80">{formatClock(left)} remaining</p>}
      <p className="text-ph-md italic text-cream/60">Hold tight. The host will continue shortly.</p>
    </div>
  );
}
