import { describe, expect, it } from 'vitest';
import RedisMock from 'ioredis-mock';
import { MemoryRoomStore } from './MemoryRoomStore';
import { RedisRoomStore } from './RedisRoomStore';
import type { RoomSnapshot, RoomStore } from './types';

const snap = (code: string): RoomSnapshot => ({
  v: 1,
  code,
  status: 'lobby',
  locked: false,
  settings: { difficulty: 'normal' },
  hostTokenHash: 'h'.repeat(64),
  players: [{ id: 'p1', name: 'Ann', tokenHash: 't'.repeat(64) }],
  game: null,
});

let clockNow = 1_000;
let n = 0;
const makers: [string, () => RoomStore][] = [
  ['memory', () => new MemoryRoomStore(() => clockNow)],
  ['redis (mock)', () => new RedisRoomStore(new RedisMock() as never, `test${n++}:`)],
];

describe.each(makers)('RoomStore: %s', (_name, make) => {
  it('round-trips a snapshot exactly', async () => {
    const store = make();
    await store.save('AAAAAA', snap('AAAAAA'), 60_000);
    await store.save('BBBBBB', snap('BBBBBB'), 60_000);
    const all = await store.loadAll();
    expect(all.map((s) => s.code).sort()).toEqual(['AAAAAA', 'BBBBBB']);
    expect(all.find((s) => s.code === 'AAAAAA')).toEqual(snap('AAAAAA'));
  });

  it('overwrites and deletes', async () => {
    const store = make();
    await store.save('AAAAAA', snap('AAAAAA'), 60_000);
    await store.save('AAAAAA', { ...snap('AAAAAA'), locked: true }, 60_000);
    expect((await store.loadAll()).map((s) => s.locked)).toEqual([true]);
    await store.delete('AAAAAA');
    expect(await store.loadAll()).toEqual([]);
  });

  it('ignores foreign-version entries', async () => {
    const store = make();
    await store.save('AAAAAA', { ...snap('AAAAAA'), v: 99 as never }, 60_000);
    expect(await store.loadAll()).toEqual([]);
  });
});

describe('expiry', () => {
  it('memory store drops entries after their ttl', async () => {
    clockNow = 1_000;
    const store = new MemoryRoomStore(() => clockNow);
    await store.save('AAAAAA', snap('AAAAAA'), 5_000);
    clockNow = 5_999;
    expect(await store.loadAll()).toHaveLength(1);
    clockNow = 6_001;
    expect(await store.loadAll()).toHaveLength(0);
  });

  it('redis store sets a ttl on every key', async () => {
    const redis = new RedisMock();
    const store = new RedisRoomStore(redis as never, 'test:');
    await store.save('AAAAAA', snap('AAAAAA'), 90_000);
    const ttl = await redis.pttl('test:AAAAAA');
    expect(ttl).toBeGreaterThan(0);
    expect(ttl).toBeLessThanOrEqual(90_000);
  });
});

describe('createStore', () => {
  it('stays in memory in laptop mode, and online without a Redis URL', async () => {
    const { createStore } = await import('./createStore');
    expect(createStore({ REDIS_URL: 'redis://localhost:6379' }, false)).toBeUndefined();
    expect(createStore({}, true)).toBeUndefined();
    expect(createStore({ REDIS_URL: '  ' }, true)).toBeUndefined();
  });
});

describe('scoreboard in snapshots', () => {
  it('is saved with the room and comes back after a restore, without being counted twice', async () => {
    const { Room } = await import('../room/Room');
    const { recordGame, EMPTY_SCOREBOARD } = await import('@tln/shared');
    const room = new Room('ABC234', { joinBaseUrl: 'http://x' });
    const summary = { players: [{ id: 'p1', name: 'Sal', role: 'mafia' as const, team: 'mafia' as const, alive: true }], history: [] };
    room.players.set('p1', { id: 'p1', name: 'Sal', portrait: 'flapper', token: '', tokenHash: 'h', connected: false });
    expect(room.scoreGame(summary, 'mafia')).toBe(true);
    const back = new Room('ABC234', { joinBaseUrl: 'http://x' }, JSON.parse(JSON.stringify(room.snapshot(null))));
    expect(back.scoreboard).toEqual(recordGame(EMPTY_SCOREBOARD, summary, 'mafia', new Set(['p1'])));
    expect(back.scoreGame(summary, 'mafia')).toBe(false);
    expect(back.scoreboard.games).toBe(1);
  });

  it('restores an old snapshot without a scoreboard as an empty one', async () => {
    const { Room } = await import('../room/Room');
    const room = new Room('ABC234', { joinBaseUrl: 'http://x' });
    const snap = JSON.parse(JSON.stringify(room.snapshot(null)));
    delete snap.scoreboard;
    delete snap.scored;
    expect(new Room('ABC234', { joinBaseUrl: 'http://x' }, snap).scoreboard).toEqual({ games: 0, rows: [], highlights: [] });
  });
});
