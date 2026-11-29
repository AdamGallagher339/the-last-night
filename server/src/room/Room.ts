import { randomBytes, randomUUID } from 'node:crypto';
import {
  DEFAULT_SETTINGS,
  LOBBY,
  nameKey,
  normalizeName,
  parseSettingsPatch,
  type Difficulty,
  type ErrorCode,
  type GameSettings,
  type LobbyPublicView,
} from '@tln/shared';

export interface Player {
  id: string;
  name: string;
  /** Secret session token. Never put this in a view. */
  token: string;
  connected: boolean;
  /** Opaque transport id of the player's current socket. Room knows nothing else about sockets. */
  socketId?: string;
}

export type RoomStatus = 'lobby' | 'starting';

/**
 * Extension points for later stages. Stage 3 sets `onStart` to create the game engine; Stage 2 leaves it
 * unset, so starting only locks the lobby and moves the room to `starting`.
 */
export interface RoomHooks {
  onStart?: (room: Room) => void;
}

export interface RoomOptions {
  joinBaseUrl: string;
  hooks?: RoomHooks;
}

export type Fail = { ok: false; code: ErrorCode; message: string };
export type Result<T = object> = ({ ok: true } & T) | Fail;
const fail = (code: ErrorCode, message: string): Fail => ({ ok: false, code, message });

/** Engine-agnostic room: who is here, settings, and whether the doors are locked. */
export class Room {
  readonly players = new Map<string, Player>();
  readonly settings: { difficulty: Difficulty } = { difficulty: 'normal' };
  /** Timers and Mafia count for the next game; public, lobby-only, applied when the game starts. */
  readonly gameSettings: GameSettings = { ...DEFAULT_SETTINGS };
  locked = false;
  status: RoomStatus = 'lobby';
  /** Online mode: secret that authorises this room's host socket. Never put this in a view. */
  readonly hostToken = randomBytes(32).toString('hex');

  constructor(
    readonly code: string,
    private readonly options: RoomOptions,
  ) {}

  join(rawName: unknown, socketId: string): Result<{ player: Player }> {
    if (this.locked) return fail('locked', 'The game has already begun. Only returning players may rejoin.');
    if (this.players.size >= LOBBY.MAX_PLAYERS) return fail('full', `The room is full (${LOBBY.MAX_PLAYERS} players).`);
    const parsed = normalizeName(rawName);
    if (!parsed.ok) return fail('bad-name', parsed.message);
    const key = nameKey(parsed.name);
    for (const p of this.players.values()) {
      if (nameKey(p.name) === key) return fail('name-taken', 'That name is already taken. Choose another.');
    }
    const player: Player = {
      id: randomUUID(),
      name: parsed.name,
      token: randomBytes(32).toString('hex'),
      connected: true,
      socketId,
    };
    this.players.set(player.id, player);
    return { ok: true, player };
  }

  /** Rebinds a known player to a new socket. `previousSocketId` is set when the old socket was still live. */
  resume(token: string, socketId: string): Result<{ player: Player; previousSocketId?: string }> {
    const player = this.findByToken(token);
    if (!player) return fail('bad-token', 'Your session has expired. Please join again.');
    const previousSocketId = player.connected ? player.socketId : undefined;
    player.socketId = socketId;
    player.connected = true;
    return { ok: true, player, previousSocketId: previousSocketId === socketId ? undefined : previousSocketId };
  }

  /** Marks the player on this socket disconnected. Stale sockets (already replaced) are ignored. */
  disconnect(socketId: string): Player | undefined {
    const player = this.playerBySocket(socketId);
    if (!player) return undefined;
    player.connected = false;
    player.socketId = undefined;
    return player;
  }

  remove(playerId: string): Player | undefined {
    const player = this.players.get(playerId);
    if (player) this.players.delete(playerId);
    return player;
  }

  setDifficulty(difficulty: Difficulty): Result {
    if (this.status !== 'lobby') return fail('wrong-phase', 'The difficulty can only change in the lobby.');
    this.settings.difficulty = difficulty;
    return { ok: true };
  }

  /** Merges a validated, clamped patch. Unknown keys or wrong types change nothing. */
  setGameSettings(raw: unknown): Result {
    if (this.status !== 'lobby') return fail('wrong-phase', 'The game settings can only change in the lobby.');
    const parsed = parseSettingsPatch(raw);
    if (!parsed.ok) return fail('bad-request', parsed.message);
    Object.assign(this.gameSettings, parsed.patch);
    return { ok: true };
  }

  /** Validates, locks the lobby and fires the `onStart` hook (Stage 3 starts the engine there). */
  start(): Result {
    if (this.status !== 'lobby') return fail('wrong-phase', 'The game has already started.');
    const connected = this.connectedCount();
    if (connected < LOBBY.MIN_PLAYERS) {
      return fail('not-enough-players', `At least ${LOBBY.MIN_PLAYERS} connected players are needed (${connected} here).`);
    }
    if (connected > LOBBY.MAX_PLAYERS) return fail('too-many-players', `At most ${LOBBY.MAX_PLAYERS} players.`);
    const away = [...this.players.values()].filter((p) => !p.connected).map((p) => p.name);
    if (away.length) {
      return fail('disconnected-players', `Remove disconnected players before starting: ${away.join(', ')}.`);
    }
    this.locked = true;
    this.status = 'starting';
    this.options.hooks?.onStart?.(this);
    return { ok: true };
  }

  /** After a finished game: same players, doors open, a new game can be started. */
  reopen(): void {
    this.locked = false;
    this.status = 'lobby';
  }

  playerBySocket(socketId: string): Player | undefined {
    for (const p of this.players.values()) if (p.socketId === socketId) return p;
    return undefined;
  }

  connectedCount(): number {
    let n = 0;
    for (const p of this.players.values()) if (p.connected) n++;
    return n;
  }

  /** Safe for the TV and every player: no tokens, no socket ids. */
  publicView(): LobbyPublicView {
    return {
      code: this.code,
      joinUrl: `${this.options.joinBaseUrl}/join/${this.code}`,
      players: [...this.players.values()].map((p) => ({ id: p.id, name: p.name, connected: p.connected })),
      count: this.players.size,
      min: LOBBY.MIN_PLAYERS,
      max: LOBBY.MAX_PLAYERS,
      difficulty: this.settings.difficulty,
      settings: { ...this.gameSettings },
      locked: this.locked,
    };
  }

  private findByToken(token: string): Player | undefined {
    for (const p of this.players.values()) if (p.token === token) return p;
    return undefined;
  }
}
