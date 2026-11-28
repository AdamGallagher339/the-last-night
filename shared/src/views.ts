/** Views are built per recipient. PublicView-style objects go to the TV and everyone; private ones to one socket. */

export type Difficulty = 'normal' | 'difficult';

export interface LobbyPlayerView {
  id: string;
  name: string;
  connected: boolean;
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
  locked: boolean;
}

/** Goes only to the one socket that owns the player. */
export interface PlayerSelfView {
  playerId: string;
  name: string;
}
