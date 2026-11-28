/** Socket.IO contract shared by server and client. */
import type { GamePrivateView, GamePublicView } from './engine/views';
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
  hostReturnToLobby: 'host:returnToLobby',
  gamePublic: 'game:public',
  gamePrivate: 'game:private',
  gameClosed: 'game:closed',
  mafiaChat: 'mafia:chat',
  mafiaPick: 'mafia:pick',
  mafiaConfirm: 'mafia:confirm',
  doctorProtect: 'doctor:protect',
  detectiveInvestigate: 'detective:investigate',
  voteCast: 'vote:cast',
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
  | 'no-such-player'
  | 'disconnected-players'
  | 'dead'
  | 'bad-target'
  | 'already-acted'
  | 'rate-limited'
  | 'no-game';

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
  /** Public game state: host + every joined player. Never contains secrets before gameOver. */
  'game:public': (view: GamePublicView) => void;
  /** One player's own secrets: only ever sent to that player's socket. */
  'game:private': (view: GamePrivateView) => void;
  /** The game was closed (host returned to the lobby); clients show the lobby again. */
  'game:closed': () => void;
}

export interface ClientToServer {
  'lobby:join': (payload: { code: string; name: string }) => void;
  'lobby:resume': (payload: { token: string }) => void;
  'host:setDifficulty': (payload: { difficulty: Difficulty }) => void;
  'host:startGame': () => void;
  'host:removePlayer': (payload: { playerId: string }) => void;
  'host:returnToLobby': () => void;
  'mafia:chat': (payload: { text: string }) => void;
  'mafia:pick': (payload: { targetId: string }) => void;
  'mafia:confirm': () => void;
  'doctor:protect': (payload: { targetId: string }) => void;
  'detective:investigate': (payload: { targetId: string }) => void;
  'vote:cast': (payload: { targetId: string }) => void;
}

export interface ServerInfo {
  joinBaseUrl: string;
  port: number;
}
