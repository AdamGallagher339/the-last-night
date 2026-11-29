import type { GamePublicView } from '@tln/shared';
import { Gazette } from './gazette/Gazette';
import { Roster } from './gazette/Roster';

/**
 * Final summary: the Blackwood Gazette (night-by-night recap) beside the role list. Roles and history are only
 * allowed once the game is over, so this refuses to render in any other phase, even if a view carried a summary.
 */
export function Summary({ view, onReturnToLobby }: { view: GamePublicView; onReturnToLobby: () => void }) {
  if (view.phase !== 'gameOver' || !view.summary) return null;
  return (
    <div data-testid="summary" className="absolute inset-0 z-50 flex flex-col items-center gap-[1.2vw] bg-noir px-[3vw] py-[2vw]">
      <div className="flex min-h-0 w-full flex-1 gap-[2.5vw] border-[0.25vw] border-[#1d1710] bg-[#e4d7b8] px-[2.5vw] py-[1.5vw] shadow-[0_0_4vw_rgba(0,0,0,0.9)]">
        <Gazette summary={view.summary} winner={view.winner} />
        <Roster players={view.summary.players} />
      </div>
      <button
        type="button"
        onClick={onReturnToLobby}
        className="border-2 border-gold bg-burgundy px-[4vw] py-[0.8vw] font-display text-[2.4vw] text-cream hover:bg-burgundy/80"
      >
        Return to lobby
      </button>
    </div>
  );
}
