import type { GameState } from '@tln/shared';
import type { Room } from '../room/Room';
import type { RoomManager } from '../room/RoomManager';
import type { RoomSnapshot, RoomStore } from './types';

/** What the persistence layer needs from the game wiring (kept narrow so tests can stub it). */
export interface GamesAccess {
  /** The room's current engine state, if a game exists for it. */
  state(code: string): GameState | undefined;
  /** Recreates the room's game from a saved state and re-arms its timer. */
  restore(room: Room, state: GameState): void;
}

export interface PersistenceOptions {
  store: RoomStore;
  manager: RoomManager;
  games: GamesAccess;
  /** How long a saved room lives in the store; match the idle expiry. */
  ttlMs: number;
  /** Change check (and so the write rate: at most one save per room per tick). Default 1 s. */
  intervalMs?: number;
  /** Boot restore gives up on a store that does not answer after this long. Default 5 s. */
  restoreTimeoutMs?: number;
  now?: () => number;
  log?: (message: string) => void;
}

export interface Persistence {
  /** Loads saved rooms into the manager and games. Never throws; returns how many rooms came back. */
  restore(): Promise<number>;
  /** Saves rooms that changed (or whose ttl is getting old) and forgets removed ones. Never throws. */
  flush(): Promise<void>;
  /** Starts the periodic flush. */
  start(): void;
  /** Stops the periodic flush and writes once more (clean shutdown). */
  stop(): Promise<void>;
  /** Stops the periodic flush without writing (tests simulating a crash). */
  halt(): void;
}

export function createPersistence(options: PersistenceOptions): Persistence {
  const { store, manager, games, ttlMs } = options;
  const now = options.now ?? Date.now;
  const log = options.log ?? ((m: string) => console.warn(m));
  const saved = new Map<string, { json: string; at: number }>();
  let timer: ReturnType<typeof setInterval> | undefined;
  let inFlight: Promise<void> | undefined;
  let down = false;

  const fail = (what: string, error: unknown) => {
    if (down) return;
    down = true;
    log(`[persist] Room store unavailable (${what}: ${error instanceof Error ? error.message : String(error)}); games stay in memory until it returns.`);
  };
  const ok = () => {
    if (!down) return;
    down = false;
    log('[persist] Room store is back; saving rooms again.');
  };

  const snapshotOf = (room: Room): RoomSnapshot => room.snapshot(games.state(room.code) ?? null);

  async function restore(): Promise<number> {
    let timeout: ReturnType<typeof setTimeout> | undefined;
    let snapshots: RoomSnapshot[];
    try {
      snapshots = await Promise.race([
        store.loadAll(),
        new Promise<never>((_, reject) => {
          timeout = setTimeout(() => reject(new Error('timed out')), options.restoreTimeoutMs ?? 5000);
          timeout.unref?.();
        }),
      ]);
    } catch (error) {
      fail('restore', error);
      return 0;
    } finally {
      clearTimeout(timeout);
    }
    ok();
    let restored = 0;
    for (const snap of snapshots) {
      try {
        const room = manager.restore(snap);
        if (snap.game) games.restore(room, snap.game);
        restored++;
      } catch (error) {
        manager.remove(snap.code);
        log(`[persist] Skipped room ${String(snap.code)} that could not be restored: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
    if (restored) log(`[persist] Restored ${restored} room${restored === 1 ? '' : 's'}.`);
    return restored;
  }

  async function run(): Promise<void> {
    const at = now();
    const live = new Set<string>();
    try {
      for (const room of manager.all()) {
        live.add(room.code);
        const json = JSON.stringify(snapshotOf(room));
        const last = saved.get(room.code);
        if (last && last.json === json && at - last.at < ttlMs / 4) continue;
        await store.save(room.code, JSON.parse(json) as RoomSnapshot, ttlMs);
        saved.set(room.code, { json, at });
        ok();
      }
      for (const code of [...saved.keys()]) {
        if (live.has(code)) continue;
        await store.delete(code);
        saved.delete(code);
        ok();
      }
    } catch (error) {
      fail('save', error);
    }
  }

  const flush = () => (inFlight ??= run().finally(() => (inFlight = undefined)));

  return {
    restore,
    flush,
    start() {
      timer ??= setInterval(() => void flush(), options.intervalMs ?? 1000);
      timer.unref();
    },
    async stop() {
      clearInterval(timer);
      timer = undefined;
      await flush();
    },
    halt() {
      clearInterval(timer);
      timer = undefined;
    },
  };
}
