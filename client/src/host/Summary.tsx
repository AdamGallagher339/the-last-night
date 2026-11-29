import type { GamePublicView, Scoreboard } from '@tln/shared';
import { facesOf } from '../portraits/faces';
import { ScoreboardPanel } from '../components/host/ScoreboardPanel';
import { Gazette } from './gazette/Gazette';
import { Roster } from './gazette/Roster';

/** What the host can do from the final screen besides returning to the lobby. */
export interface EndingControls {
  scoreboard: Scoreboard;
  onPlayAgain: () => void;
  onNewEvening: () => void;
  /** The server's reason when Play again is refused (e.g. too few players here). */
  error: string | null;
}

const BUTTON = 'border-2 border-gold bg-burgundy px-[3vw] py-[0.8vw] font-display text-[2.4vw] text-cream hover:bg-burgundy/80';

/**
 * Final summary: the Blackwood Gazette (night-by-night recap) beside the role list and the evening scoreboard. Roles and
 * history are only allowed once the game is over, so this refuses to render in any other phase, even if a view carried a summary.
 */
export function Summary({ view, onReturnToLobby, ending }: { view: GamePublicView; onReturnToLobby: () => void; ending?: EndingControls }) {
  if (view.phase !== 'gameOver' || !view.summary) return null;
  return (
    <div data-testid="summary" className="absolute inset-0 z-50 flex flex-col items-center gap-[1.2vw] bg-noir px-[3vw] py-[2vw]">
      <div className="flex min-h-0 w-full flex-1 gap-[2.5vw] border-[0.25vw] border-[#1d1710] bg-[#e4d7b8] px-[2.5vw] py-[1.5vw] shadow-[0_0_4vw_rgba(0,0,0,0.9)]">
        <Gazette summary={view.summary} winner={view.winner} />
        <div className="flex min-h-0 w-[30vw] flex-col gap-[1vw]">
          <Roster players={view.summary.players} faces={facesOf(view.players)} />
          {ending && <ScoreboardPanel board={ending.scoreboard} dark={false} faces={facesOf(view.players)} />}
        </div>
      </div>
      {ending?.error && (
        <p role="alert" data-testid="host-error" className="text-[1.8vw] text-blood">
          {ending.error}
        </p>
      )}
      <div className="flex items-center gap-[2vw]">
        {ending && (
          <button type="button" onClick={ending.onPlayAgain} className={BUTTON}>
            Play again
          </button>
        )}
        <button type="button" onClick={onReturnToLobby} className={BUTTON}>
          Return to lobby
        </button>
        {ending && ending.scoreboard.games > 0 && (
          <button type="button" data-testid="new-evening" onClick={ending.onNewEvening} className="text-[1.4vw] italic text-cream/60 underline hover:text-cream">
            New evening
          </button>
        )}
      </div>
    </div>
  );
}
