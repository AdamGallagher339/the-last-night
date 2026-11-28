import type { GamePublicView } from '@tln/shared';

export interface SceneProps {
  view: GamePublicView;
  /** Beat inside the scene, see `sceneFor`. */
  step: number;
  now: number;
  onReturnToLobby: () => void;
  /** How long the ending plays before the final summary appears. */
  summaryDelayMs: number;
}
