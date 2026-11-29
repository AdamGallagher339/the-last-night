import { NAME_FREE_LINES, SPOKEN, type GamePublicView } from '@tln/shared';
import type { SceneState } from '../sceneFor';
import { narrationFor } from './narrationFor';

/** `laptop` says player names (live voice); `online` says only fixed lines that were recorded in advance. */
export type NarrationMode = 'laptop' | 'online';

const titled = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();

/** The display (often UPPERCASE) name back to the player's own spelling. */
const realName = (view: GamePublicView, shown: string): string => view.players.find((p) => p.name.toUpperCase() === shown.toUpperCase())?.name ?? titled(shown);

/**
 * One line that carries a player name, as spoken: the real name on the laptop, a fixed line online.
 * Null when the line carries no name (it is then a static line with a written spoken version).
 */
function named(line: string, view: GamePublicView, mode: NarrationMode, scene: SceneState): string | null {
  const dead = /^(.+) WAS FOUND DEAD THIS MORNING\.$/.exec(line);
  if (dead) return mode === 'online' ? NAME_FREE_LINES.found : `${realName(view, dead[1]!)} was found dead this morning.`;
  const out = /^(.+) HAS BEEN ELIMINATED\.$/.exec(line);
  if (out) return mode === 'online' ? NAME_FREE_LINES.eliminated : `${realName(view, out[1]!)} has been eliminated.`;
  const votes = /^(.+) has the most votes\.$/.exec(line);
  if (votes) return mode === 'online' ? NAME_FREE_LINES.mostVotes : `${votes[1]} has the most votes.`;
  const tie = /^A tie between (.+)\.$/.exec(line);
  if (tie) return mode === 'online' ? NAME_FREE_LINES.tie : `A tie between ${tie[1]}.`;
  if (scene.id === 'voting' && scene.step !== 0 && view.voting?.round === 'runoff' && !SPOKEN[line]) {
    return mode === 'online' ? NAME_FREE_LINES.runoff : `${line}.`; // "Ann or Ben"
  }
  return null;
}

/**
 * What the narrator says for a scene/beat: `narrationFor` rewritten for the ear (spelled-out years, "..." pauses,
 * sentence case). The screen keeps showing `narrationFor` unchanged. Built from the public view only.
 */
export function spokenFor(scene: SceneState, view: GamePublicView, mode: NarrationMode): string[] {
  return narrationFor(scene, view).map((line) => SPOKEN[line] ?? named(line, view, mode, scene) ?? line);
}
