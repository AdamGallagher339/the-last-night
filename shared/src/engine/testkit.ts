import type { RoleId } from '../roles/registry';
import { DEFAULT_SETTINGS, type GameSettings } from '../settings';
import type { Difficulty } from '../views';
import { createGame, type GameState } from './state';

/** Test helper: a game with explicit roles by position; player ids are p1..pN, names Name1..NameN. */
export function makeGame(roles: RoleId[], difficulty: Difficulty = 'normal', now = 0, settings: Partial<GameSettings> = {}): GameState {
  const players = roles.map((_, i) => ({ id: `p${i + 1}`, name: `Name${i + 1}` }));
  const map = Object.fromEntries(players.map((p, i) => [p.id, roles[i]!]));
  return createGame({ players, difficulty, now, roles: map, settings: { ...DEFAULT_SETTINGS, ...settings } });
}
