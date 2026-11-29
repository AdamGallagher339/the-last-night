import { describe, expect, it } from 'vitest';
import { RoomManager } from '../room/RoomManager';
import { MemoryRoomStore } from './MemoryRoomStore';
import { createPersistence, type GamesAccess } from './Persistence';
import type { RoomSnapshot, RoomStore } from './types';

const noGames: GamesAccess = { state: () => undefined, restore: () => undefined };
const newManager = () => new RoomManager({ joinBaseUrl: 'http://x', maxRooms: 10, idleMs: 1000 });
let now = 1_000_000;
const clock = () => now;

function setup(store: RoomStore, manager = newManager()) {
  const logs: string[] = [];
  const persistence = createPersistence({ store, manager, games: noGames, ttlMs: 60_000, now: clock, log: (m) => logs.push(m), restoreTimeoutMs: 50 });
  return { manager, persistence, logs };
}

describe('Persistence', () => {
  it('stores token hashes, never plain tokens', async () => {
    const store = new MemoryRoomStore(clock);
    const { manager, persistence } = setup(store);
    const room = manager.createHosted();
    const ann = room.join('Ann', 's1');
    if (!ann.ok) throw new Error('join failed');
    await persistence.flush();
    const raw = store.raw(room.code)!;
    expect(raw).not.toContain(room.hostToken);
    expect(raw).not.toContain(ann.player.token);
    expect(raw).toContain('tokenHash');
    expect(raw).toContain('hostTokenHash');
  });

  it('restores a lobby: same code, players, settings, and the same tokens still work', async () => {
    const store = new MemoryRoomStore(clock);
    const a = setup(store);
    const room = a.manager.createHosted();
    const ann = room.join('Ann', 's1');
    if (!ann.ok) throw new Error('join failed');
    room.setDifficulty('difficult');
    await a.persistence.flush();

    const b = setup(store);
    expect(await b.persistence.restore()).toBe(1);
    const back = b.manager.get(room.code)!;
    expect(back.settings.difficulty).toBe('difficult');
    expect(back.checkHostToken(room.hostToken)).toBe(true);
    expect(back.checkHostToken('nope')).toBe(false);
    const resumed = back.resume(ann.player.token, 's2');
    expect(resumed.ok && resumed.player.id).toBe(ann.player.id);
    expect(back.resume('wrong', 's3').ok).toBe(false);
  });

  it('restores the lobby game settings (timers, Mafia count)', async () => {
    const store = new MemoryRoomStore(clock);
    const a = setup(store);
    const room = a.manager.createHosted();
    expect(room.setGameSettings({ familySeconds: 90, familySize: 2 }).ok).toBe(true);
    expect(room.gameSettings).toMatchObject({ familySeconds: 90, familySize: 2 });
    await a.persistence.flush();
    const b = setup(store);
    await b.persistence.restore();
    expect(b.manager.get(room.code)!.gameSettings).toMatchObject({ familySeconds: 90, familySize: 2 });
  });

  it('a restored player starts disconnected', async () => {
    const store = new MemoryRoomStore(clock);
    const a = setup(store);
    const room = a.manager.createHosted();
    room.join('Ann', 's1');
    await a.persistence.flush();
    const b = setup(store);
    await b.persistence.restore();
    expect([...b.manager.get(room.code)!.players.values()].map((p) => p.connected)).toEqual([false]);
  });

  it('writes only when something changed, and refreshes the ttl occasionally', async () => {
    const saves: string[] = [];
    const store = new MemoryRoomStore(clock);
    const spy: RoomStore = {
      save: (c, s, t) => (saves.push(c), store.save(c, s, t)),
      loadAll: () => store.loadAll(),
      delete: (c) => store.delete(c),
    };
    const { manager, persistence } = setup(spy);
    const room = manager.createHosted();
    await persistence.flush();
    await persistence.flush();
    expect(saves).toHaveLength(1);
    room.setDifficulty('difficult');
    await persistence.flush();
    expect(saves).toHaveLength(2);
    now += 20_000; // beyond ttl / 4
    await persistence.flush();
    expect(saves).toHaveLength(3);
  });

  it('deletes a room from the store when the room is removed', async () => {
    const store = new MemoryRoomStore(clock);
    const { manager, persistence } = setup(store);
    const room = manager.createHosted();
    await persistence.flush();
    expect(await store.loadAll()).toHaveLength(1);
    manager.remove(room.code);
    await persistence.flush();
    expect(await store.loadAll()).toHaveLength(0);
  });

  it('keeps running when the store is down: logs once, never throws', async () => {
    const down: RoomStore = {
      save: () => Promise.reject(new Error('ECONNREFUSED')),
      loadAll: () => Promise.reject(new Error('ECONNREFUSED')),
      delete: () => Promise.reject(new Error('ECONNREFUSED')),
    };
    const { manager, persistence, logs } = setup(down);
    expect(await persistence.restore()).toBe(0);
    manager.createHosted();
    await persistence.flush();
    await persistence.flush();
    await persistence.flush();
    expect(logs.filter((l) => /unavailable/i.test(l))).toHaveLength(1);
    expect(manager.all()).toHaveLength(1);
  });

  it('gives up on a store that never answers at boot', async () => {
    const hang: RoomStore = { save: () => new Promise(() => undefined), loadAll: () => new Promise(() => undefined), delete: () => new Promise(() => undefined) };
    const { persistence, logs } = setup(hang);
    expect(await persistence.restore()).toBe(0);
    expect(logs.some((l) => /unavailable/i.test(l))).toBe(true);
  });

  it('skips a snapshot it cannot restore instead of failing the boot', async () => {
    const store = new MemoryRoomStore(clock);
    const bad = { v: 1, code: 'ZZZZZZ', players: 'nope' } as unknown as RoomSnapshot;
    await store.save('ZZZZZZ', bad, 60_000);
    const { manager, persistence } = setup(store);
    expect(await persistence.restore()).toBe(0);
    expect(manager.all()).toHaveLength(0);
  });
});
