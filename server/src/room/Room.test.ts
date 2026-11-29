import { DEFAULT_SETTINGS } from '@tln/shared';
import { describe, expect, it, vi } from 'vitest';
import { Room, type Player } from './Room';

const make = (onStart = vi.fn()) => new Room('ABCDEF', { joinBaseUrl: 'http://10.0.0.5:3000', hooks: { onStart } });
function fill(room: Room, n: number) {
  return Array.from({ length: n }, (_, i) => {
    const r = room.join(`P${i}`, `s${i}`);
    if (!r.ok) throw new Error(r.message);
    return r.player;
  });
}

describe('Room.join', () => {
  it('gives unique ids and 64-hex tokens', () => {
    const [a, b] = fill(make(), 2) as [Player, Player];
    expect(a.id).not.toBe(b.id);
    expect(a.token).toMatch(/^[0-9a-f]{64}$/);
    expect(a.token).not.toBe(b.token);
  });
  it('rejects duplicate names case-insensitively', () => {
    const room = make();
    room.join('Alice', 's1');
    expect(room.join(' aLICE ', 's2')).toMatchObject({ ok: false, code: 'name-taken' });
  });
  it('rejects invalid names', () => {
    expect(make().join('   ', 's1')).toMatchObject({ ok: false, code: 'bad-name' });
  });
  it('refuses the 21st player', () => {
    const room = make();
    fill(room, 20);
    expect(room.join('Extra', 'sx')).toMatchObject({ ok: false, code: 'full' });
  });
  it('refuses joins once locked', () => {
    const room = make();
    fill(room, 5);
    room.start();
    expect(room.join('Late', 'sx')).toMatchObject({ ok: false, code: 'locked' });
  });
});

describe('Room.resume', () => {
  it('rebinds the player to the new socket', () => {
    const room = make();
    const p = fill(room, 1)[0]!;
    room.disconnect('s0');
    const r = room.resume(p.token, 'new');
    expect(r.ok && r.previousSocketId).toBeUndefined();
    expect(room.players.get(p.id)).toMatchObject({ connected: true, socketId: 'new' });
  });
  it('reports the previous socket when the player was still connected', () => {
    const room = make();
    const p = fill(room, 1)[0]!;
    expect(room.resume(p.token, 'second')).toMatchObject({ ok: true, previousSocketId: 's0' });
  });
  it('works after lock', () => {
    const room = make();
    const players = fill(room, 5);
    room.start();
    room.disconnect('s1');
    expect(room.resume(players[1]!.token, 'n')).toMatchObject({ ok: true });
  });
  it('rejects unknown tokens and tokens of removed players', () => {
    const room = make();
    const p = fill(room, 1)[0]!;
    expect(room.resume('nope', 'x')).toMatchObject({ ok: false, code: 'bad-token' });
    room.remove(p.id);
    expect(room.resume(p.token, 'x')).toMatchObject({ ok: false, code: 'bad-token' });
  });
});

describe('Room.disconnect', () => {
  it('keeps the player but marks them disconnected', () => {
    const room = make();
    const p = fill(room, 1)[0]!;
    room.disconnect('s0');
    expect(room.players.get(p.id)?.connected).toBe(false);
  });
  it('ignores a stale socket after the player resumed elsewhere', () => {
    const room = make();
    const p = fill(room, 1)[0]!;
    room.resume(p.token, 'second');
    room.disconnect('s0');
    expect(room.players.get(p.id)?.connected).toBe(true);
  });
});

describe('Room.start', () => {
  it('needs 5 connected players', () => {
    const room = make();
    fill(room, 5);
    room.disconnect('s0');
    expect(room.start()).toMatchObject({ ok: false, code: 'not-enough-players' });
    expect(room.locked).toBe(false);
  });
  it('blocks start while any lobby player is disconnected, naming them', () => {
    const room = make();
    fill(room, 6);
    room.disconnect('s3');
    const r = room.start();
    expect(r).toMatchObject({ ok: false, code: 'disconnected-players' });
    expect(r.ok === false && r.message).toContain('P3');
    expect(room.locked).toBe(false);
  });
  it('reopen() unlocks a finished game and keeps the players', () => {
    const room = make();
    fill(room, 5);
    room.start();
    room.reopen();
    expect([room.locked, room.status, room.players.size]).toEqual([false, 'lobby', 5]);
  });
  it('locks, moves to starting and calls the onStart hook once', () => {
    const onStart = vi.fn();
    const room = make(onStart);
    fill(room, 5);
    expect(room.start()).toMatchObject({ ok: true });
    expect(room.locked).toBe(true);
    expect(room.status).toBe('starting');
    expect(onStart).toHaveBeenCalledWith(room);
    expect(room.start()).toMatchObject({ ok: false, code: 'wrong-phase' });
    expect(onStart).toHaveBeenCalledTimes(1);
  });
});

describe('Room settings and views', () => {
  it('defaults to normal and can change difficulty before start only', () => {
    const room = make();
    expect(room.settings.difficulty).toBe('normal');
    expect(room.setDifficulty('difficult')).toMatchObject({ ok: true });
    fill(room, 5);
    room.start();
    expect(room.setDifficulty('normal')).toMatchObject({ ok: false, code: 'wrong-phase' });
  });
  it('builds the public view without tokens or socket ids', () => {
    const room = make();
    fill(room, 2);
    expect(room.publicView()).toEqual({
      code: 'ABCDEF',
      joinUrl: 'http://10.0.0.5:3000/join/ABCDEF',
      players: [
        { id: expect.any(String), name: 'P0', connected: true, portrait: expect.any(String) },
        { id: expect.any(String), name: 'P1', connected: true, portrait: expect.any(String) },
      ],
      count: 2,
      min: 5,
      max: 20,
      difficulty: 'normal',
      settings: DEFAULT_SETTINGS,
      scoreboard: { games: 0, rows: [], highlights: [] },
      locked: false,
    });
  });
});
