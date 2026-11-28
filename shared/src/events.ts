/** Socket.IO contract shared by server and client. */
import type { Difficulty, LobbyPublicView, PlayerSelfView } from './views';

export const NAMESPACES = { host: '/host', player: '/player' } as const;

export const EVENTS = {
  devicesCount: 'devices:count',
  lobbyView: 'lobby:view',
  lobbyJoined: 'lobby:joined',
  lobbyRemoved: 'lobby:removed',
  error: 'error',
  lobbyJoin: 'lobby:join',
  lobbyResume: 'lobby:resume',
  hostSetDifficulty: 'host:setDifficulty',
  hostStartGame: 'host:startGame',
  hostRemovePlayer: 'host:removePlayer',
} as const;

/** Connected-device counts. Contains no game data, so it is safe for the host/TV. */
export interface DevicesCount {
  devices: number;
  hosts: number;
  players: number;
}

export type ErrorCode =
  | 'bad-request'
  | 'forbidden'
  | 'bad-code'
  | 'bad-name'
  | 'name-taken'
  | 'full'
  | 'locked'
  | 'already-joined'
  | 'bad-token'
  | 'replaced'
  | 'not-enough-players'
  | 'too-many-players'
  | 'wrong-phase'
  | 'no-such-player';

export interface ErrorPayload {
  code: ErrorCode;
  message: string;
}

/** `lobby:joined` — sent to the owning socket only. The token is a secret; it never goes to the host or other players. */
export interface JoinedPayload extends PlayerSelfView {
  token: string;
}

export interface ServerToClient {
  'devices:count': (payload: DevicesCount) => void;
  'lobby:view': (view: LobbyPublicView) => void;
  'lobby:joined': (payload: JoinedPayload) => void;
  'lobby:removed': () => void;
  error: (payload: ErrorPayload) => void;
}

export interface ClientToServer {
  'lobby:join': (payload: { code: string; name: string }) => void;
  'lobby:resume': (payload: { token: string }) => void;
  'host:setDifficulty': (payload: { difficulty: Difficulty }) => void;
  'host:startGame': () => void;
  'host:removePlayer': (payload: { playerId: string }) => void;
}

export interface ServerInfo {
  joinBaseUrl: string;
  port: number;
}
