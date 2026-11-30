/** Views are built per recipient. PublicView-style objects go to the TV and everyone; private ones to one socket. */

import type { PortraitId } from './portraits';
import type { Scoreboard } from './scoreboard';
import type { GameSettings } from './settings';

export type Difficulty = 'normal' | 'difficult';

export interface LobbyPlayerView {
  id: string;
  name: string;
  connected: boolean;
  /** The portrait the player chose (public, cosmetic, unrelated to roles). */
  portrait: PortraitId;
}

/** Goes to the host and all joined players. Never contains tokens or anything secret. */
export interface LobbyPublicView {
  code: string;
  joinUrl: string;
  players: LobbyPlayerView[];
  count: number;
  min: number;
  max: number;
  difficulty: Difficulty;
  /** Timers and Mafia count chosen by the host; public. */
  settings: GameSettings;
  /** The evening's results so far. Changes only when a game ends, so it never describes the game being played. */
  scoreboard: Scoreboard;
  locked: boolean;
}

/** Goes only to the one socket that owns the player. */
export interface PlayerSelfView {
  playerId: string;
  name: string;
}
