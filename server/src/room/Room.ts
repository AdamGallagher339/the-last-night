import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import {
  DEFAULT_SETTINGS,
  EMPTY_SCOREBOARD,
  LOBBY,
  isPortraitId,
  nameKey,
  nextFreePortrait,
  normalizeName,
  parseScoreboard,
  parseSettingsPatch,
  resolveMafiaCount,
  rolesFit,
  recordGame,
  type Difficulty,
  type ErrorCode,
  type GameSettings,
  type LobbyPublicView,
  type PortraitId,
  type Scoreboard,
} from '@tln/shared';
import type { GameState, GameSummary, Winner } from '@tln/shared';
import type { RoomSnapshot } from '../persist/types';

export interface Player {
  id: string;
  name: string;
  /** Chosen look: public, cosmetic, never related to the role. */
  portrait: PortraitId;
  /** Secret session token, kept in memory only for the moment it is issued (empty for a player restored after a restart). Never put this in a view. */
  token: string;
  /** SHA-256 of the token: what is compared on resume and what is saved to the room store. */
  tokenHash: string;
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

/** Tokens are 256 random bits, so a plain SHA-256 is enough; the store never sees the token itself. */
export const hashToken = (token: string): string => createHash('sha256').update(token).digest('hex');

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
  /** The evening's results; changes only when a game ends or the host starts a new evening. */
  scoreboard: Scoreboard = { ...EMPTY_SCOREBOARD };
  /** True once the current game's result is on the scoreboard, so a restored finished game is never counted twice. */
  gameScored = false;
  status: RoomStatus = 'lobby';
  /** Online mode: secret that authorises this room's host socket. Never put this in a view. */
  readonly hostToken: string;
  private readonly hostTokenHash: string;
  /** Set when this room came back from the store; the TV gets a one-off "The story resumes…" notice. */
  resumedNotice = false;

  constructor(
    readonly code: string,
    private readonly options: RoomOptions,
    restored?: RoomSnapshot,
  ) {
    if (restored) {
      // The plain host token is gone for good (only its hash was saved); the host proves it with the same token.
      this.hostToken = '';
      this.hostTokenHash = restored.hostTokenHash;
      Object.assign(this.settings, restored.settings);
      // Re-validated like a host patch, so a damaged entry cannot smuggle odd values into the next game.
      const patch = parseSettingsPatch(restored.gameSettings ?? {});
      if (patch.ok) Object.assign(this.gameSettings, patch.patch);
      this.scoreboard = parseScoreboard(restored.scoreboard);
      this.gameScored = restored.scored === true;
      this.locked = restored.locked;
      this.status = restored.status;
      for (const p of restored.players) {
        // Snapshots from before portraits (or damaged ones) get a free portrait instead of a broken one.
        const portrait = isPortraitId(p.portrait) ? p.portrait : this.freePortrait();
        this.players.set(p.id, { id: p.id, name: p.name, portrait, token: '', tokenHash: p.tokenHash, connected: false });
      }
    } else {
      this.hostToken = randomBytes(32).toString('hex');
      this.hostTokenHash = hashToken(this.hostToken);
    }
  }

  /** Timing-safe check of a host token against the stored hash (works for restored rooms too). */
  checkHostToken(given: unknown): boolean {
    if (typeof given !== 'string' || !given) return false;
    return timingSafeEqual(Buffer.from(hashToken(given)), Buffer.from(this.hostTokenHash));
  }

  /** Everything needed to rebuild this room after a restart, with tokens hashed. */
  snapshot(game: GameState | null): RoomSnapshot {
    return {
      v: 1,
      code: this.code,
      status: this.status,
      locked: this.locked,
      settings: { ...this.settings },
      gameSettings: { ...this.gameSettings },
      hostTokenHash: this.hostTokenHash,
      players: [...this.players.values()].map((p) => ({ id: p.id, name: p.name, portrait: p.portrait, tokenHash: p.tokenHash })),
      scoreboard: this.scoreboard,
      scored: this.gameScored,
      game,
    };
  }

  join(rawName: unknown, socketId: string, rawPortrait?: unknown): Result<{ player: Player }> {
    if (this.locked) return fail('locked', 'The game has already begun. Only returning players may rejoin.');
    if (this.players.size >= LOBBY.MAX_PLAYERS) return fail('full', `The room is full (${LOBBY.MAX_PLAYERS} players).`);
    const parsed = normalizeName(rawName);
    if (!parsed.ok) return fail('bad-name', parsed.message);
    if (rawPortrait !== undefined && !isPortraitId(rawPortrait)) return fail('bad-request', 'Pick one of the portraits on offer.');
    const key = nameKey(parsed.name);
    for (const p of this.players.values()) {
      if (nameKey(p.name) === key) return fail('name-taken', 'That name is already taken. Choose another.');
    }
    const token = randomBytes(32).toString('hex');
    const player: Player = {
      id: randomUUID(),
      name: parsed.name,
      portrait: rawPortrait ?? this.freePortrait(),
      token,
      tokenHash: hashToken(token),
      connected: true,
      socketId,
    };
    this.players.set(player.id, player);
    return { ok: true, player };
  }

  /** A portrait nobody in the room has, from a random starting point (any one once all are taken). */
  private freePortrait(): PortraitId {
    return nextFreePortrait([...this.players.values()].map((p) => p.portrait), Math.floor(Math.random() * 64));
  }

  /** Lobby only: a player swaps their own portrait. Duplicates are fine. */
  setPortrait(playerId: string, raw: unknown): Result {
    const player = this.players.get(playerId);
    if (!player) return fail('no-such-player', 'You are not in this room.');
    if (this.status !== 'lobby') return fail('wrong-phase', 'Portraits can only change in the lobby.');
    if (!isPortraitId(raw)) return fail('bad-request', 'Pick one of the portraits on offer.');
    player.portrait = raw;
    return { ok: true };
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
    const fit = rolesFit(connected, this.gameSettings, resolveMafiaCount(this.gameSettings, connected));
    if (!fit.ok) return fail('bad-request', fit.message);
    const away = [...this.players.values()].filter((p) => !p.connected).map((p) => p.name);
    if (away.length) {
      return fail('disconnected-players', `Remove disconnected players before starting: ${away.join(', ')}.`);
    }
    this.locked = true;
    this.status = 'starting';
    this.gameScored = false;
    this.options.hooks?.onStart?.(this);
    return { ok: true };
  }

  /** Adds a finished game to the scoreboard, once. Players no longer in the room do not score. */
  scoreGame(summary: GameSummary, winner: Winner | null): boolean {
    if (this.gameScored) return false;
    this.gameScored = true;
    this.scoreboard = recordGame(this.scoreboard, summary, winner, new Set(this.players.keys()));
    return true;
  }

  /** A fresh evening: forget every result so far. */
  newEvening(): void {
    this.scoreboard = { ...EMPTY_SCOREBOARD, rows: [], highlights: [] };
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
      players: [...this.players.values()].map((p) => ({ id: p.id, name: p.name, connected: p.connected, portrait: p.portrait })),
      count: this.players.size,
      min: LOBBY.MIN_PLAYERS,
      max: LOBBY.MAX_PLAYERS,
      difficulty: this.settings.difficulty,
      settings: { ...this.gameSettings },
      scoreboard: this.scoreboard,
      locked: this.locked,
    };
  }

  private findByToken(token: string): Player | undefined {
    const hash = hashToken(token);
    for (const p of this.players.values()) {
      if (p.tokenHash.length === hash.length && timingSafeEqual(Buffer.from(p.tokenHash), Buffer.from(hash))) return p;
    }
    return undefined;
  }
}
