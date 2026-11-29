/** Socket.IO contract shared by server and client. */
import type { GamePrivateView, GamePublicView } from './engine/views';
import type { GameSettings } from './settings';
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
  lobbySetPortrait: 'lobby:setPortrait',
  hostSetDifficulty: 'host:setDifficulty',
  hostSetSettings: 'host:setSettings',
  hostStartGame: 'host:startGame',
  hostRemovePlayer: 'host:removePlayer',
  hostReturnToLobby: 'host:returnToLobby',
  hostPause: 'host:pause',
  hostResume: 'host:resume',
  hostRestartPhase: 'host:restartPhase',
  hostSkipCinematic: 'host:skipCinematic',
  hostAdvancePhase: 'host:advancePhase',
  hostCancelAction: 'host:cancelAction',
  hostEndGame: 'host:endGame',
  hostRestartGame: 'host:restartGame',
  hostPlayAgain: 'host:playAgain',
  hostNewEvening: 'host:newEvening',
  gameNotice: 'game:notice',
  gamePublic: 'game:public',
  gamePrivate: 'game:private',
  gameClosed: 'game:closed',
  mafiaChat: 'mafia:chat',
  ghostChat: 'ghost:chat',
  mafiaPick: 'mafia:pick',
  mafiaConfirm: 'mafia:confirm',
  doctorProtect: 'doctor:protect',
  detectiveInvestigate: 'detective:investigate',
  bodyguardGuard: 'bodyguard:guard',
  mayorReveal: 'mayor:reveal',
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
  | 'no-game'
  | 'paused';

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
  /** A one-line public announcement (a player left). Public text only; never roles or night actions. */
  'game:notice': (payload: { text: string }) => void;
}

export interface ClientToServer {
  /** `portrait` is optional; the server picks a free one when it is missing and rejects ids off the allow-list. */
  'lobby:join': (payload: { code: string; name: string; portrait?: string }) => void;
  /** Lobby only: change my own portrait. */
  'lobby:setPortrait': (payload: { portrait: string }) => void;
  'lobby:resume': (payload: { token: string }) => void;
  'host:setDifficulty': (payload: { difficulty: Difficulty }) => void;
  /** Lobby only; a partial patch of known keys, validated and clamped by the server. */
  'host:setSettings': (payload: Partial<GameSettings>) => void;
  'host:startGame': () => void;
  'host:removePlayer': (payload: { playerId: string }) => void;
  'host:returnToLobby': () => void;
  'host:pause': () => void;
  'host:resume': () => void;
  'host:restartPhase': () => void;
  'host:skipCinematic': () => void;
  'host:advancePhase': () => void;
  'host:cancelAction': () => void;
  'host:endGame': () => void;
  'host:restartGame': () => void;
  'host:playAgain': () => void;
  'host:newEvening': () => void;
  'mafia:chat': (payload: { text: string }) => void;
  /** Dead players only; delivered inside the private views of dead players, never to the living or the host. */
  'ghost:chat': (payload: { text: string }) => void;
  'mafia:pick': (payload: { targetId: string }) => void;
  'mafia:confirm': () => void;
  'doctor:protect': (payload: { targetId: string }) => void;
  'detective:investigate': (payload: { targetId: string }) => void;
  'bodyguard:guard': (payload: { targetId: string }) => void;
  'mayor:reveal': () => void;
  'vote:cast': (payload: { targetId: string }) => void;
}

export interface ServerInfo {
  joinBaseUrl: string;
  port: number;
  /** Only present (as `online`) on a hosted server; absent means the laptop. */
  mode?: 'online';
}
