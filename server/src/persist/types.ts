import { isPortraitId, nextFreePortrait, type GameState, type Scoreboard } from '@tln/shared';
import type { RoomStatus } from '../room/Room';

/**
 * Everything needed to bring a room back after a restart. Secrets stay server-side: session and host tokens are
 * stored only as SHA-256 hashes, and nothing here is ever sent to a client.
 */
export interface RoomSnapshot {
  v: 1;
  code: string;
  status: RoomStatus;
  locked: boolean;
  /** Copied generically, so settings added later are saved without touching this file. */
  settings: Record<string, unknown>;
  /** The lobby's game settings (timers, Mafia count). Absent in snapshots saved before P2.1. */
  gameSettings?: Record<string, unknown>;
  hostTokenHash: string;
  /** The evening scoreboard and whether the current game is already on it. Absent in snapshots saved before P3. */
  scoreboard?: Scoreboard;
  scored?: boolean;
  players: { id: string; name: string; portrait?: string; tokenHash: string }[];
  /** The full engine state of the running (or finished) game; null in the lobby. */
  game: GameState | null;
}

export const SNAPSHOT_VERSION = 1;

/** Where room snapshots live. Implementations may throw or reject; `Persistence` handles that. */
export interface RoomStore {
  /** Saves (replaces) one room; the entry expires `ttlMs` after this call. */
  save(code: string, snapshot: RoomSnapshot, ttlMs: number): Promise<void>;
  /** Every unexpired snapshot of a version this build understands. */
  loadAll(): Promise<RoomSnapshot[]>;
  delete(code: string): Promise<void>;
  close?(): Promise<void>;
}

const isText = (v: unknown): v is string => typeof v === 'string' && v.length > 0;

/** Shape check, so a damaged or hand-edited entry is skipped rather than crashing the boot. */
function isSnapshot(v: unknown): v is RoomSnapshot {
  if (typeof v !== 'object' || v === null) return false;
  const s = v as Partial<RoomSnapshot>;
  return (
    s.v === SNAPSHOT_VERSION &&
    isText(s.code) &&
    (s.status === 'lobby' || s.status === 'starting') &&
    typeof s.locked === 'boolean' &&
    typeof s.settings === 'object' &&
    s.settings !== null &&
    isText(s.hostTokenHash) &&
    Array.isArray(s.players) &&
    s.players.every((p) => isText(p?.id) && isText(p?.name) && isText(p?.tokenHash)) &&
    (s.game === null || (typeof s.game === 'object' && Array.isArray((s.game as GameState).players)))
  );
}

/** Parses stored JSON; undefined when it is not a snapshot this build understands. */
export function parseSnapshot(raw: string | null): RoomSnapshot | undefined {
  if (!raw) return undefined;
  try {
    const value = JSON.parse(raw) as Partial<RoomSnapshot> | null;
    if (!isSnapshot(value)) return undefined;
    // A game saved before the Gazette existed has no history; start it empty so the engine can append.
    if (value.game && !Array.isArray(value.game.history)) value.game.history = [];
    // Games saved before portraits (or with an off-list id) get a free allow-listed one.
    if (value.game) {
      const players = value.game.players;
      players.forEach((p, i) => {
        if (!isPortraitId(p.portrait)) p.portrait = nextFreePortrait(players.slice(0, i).map((q) => q.portrait), i);
      });
    }
    return value;
  } catch {
    return undefined;
  }
}
