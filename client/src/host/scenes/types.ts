import type { GamePublicView } from '@tln/shared';
import type { EndingControls } from '../Summary';

export interface SceneProps {
  view: GamePublicView;
  /** Beat inside the scene, see `sceneFor`. */
  step: number;
  now: number;
  onReturnToLobby: () => void;
  /** Play again, scoreboard and New evening on the final screen (omitted where not needed). */
  ending?: EndingControls;
  /** How long the ending plays before the final summary appears. */
  summaryDelayMs: number;
}
