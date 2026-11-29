import { PORTRAIT_IDS, isPortraitId } from '@tln/shared';
import { describe, expect, it } from 'vitest';
import { Room } from './Room';

const make = () => new Room('ABCDEF', { joinBaseUrl: 'http://10.0.0.5:3000' });
const joined = (room: Room, name: string, portrait?: unknown) => {
  const r = room.join(name, `s-${name}`, portrait);
  if (!r.ok) throw new Error(r.message);
  return r.player;
};

describe('portraits in the room', () => {
  it('uses the portrait the player chose', () => {
    expect(joined(make(), 'Ann', 'sailor').portrait).toBe('sailor');
  });
  it('rejects an id that is not on the allow-list', () => {
    for (const bad of ['detective', 'x', '', 3, {}, '__proto__']) {
      expect(make().join('Ann', 's', bad)).toMatchObject({ ok: false, code: 'bad-request' });
    }
  });
  it('gives a missing choice a free portrait, different from everyone else while some are free', () => {
    const room = make();
    const ids = Array.from({ length: PORTRAIT_IDS.length }, (_, i) => joined(room, `P${i}`).portrait);
    expect(new Set(ids).size).toBe(PORTRAIT_IDS.length);
    expect(isPortraitId(joined(room, 'Extra').portrait)).toBe(true);
  });
  it('allows duplicates when chosen', () => {
    const room = make();
    joined(room, 'A', 'banker');
    expect(joined(room, 'B', 'banker').portrait).toBe('banker');
  });
  it('changes in the lobby only, validated', () => {
    const room = make();
    const p = joined(room, 'Ann', 'banker');
    expect(room.setPortrait(p.id, 'nurse')).toEqual({ ok: true });
    expect(p.portrait).toBe('nurse');
    expect(room.setPortrait(p.id, 'doctor')).toMatchObject({ ok: false, code: 'bad-request' });
    expect(room.setPortrait('nobody', 'nurse')).toMatchObject({ ok: false, code: 'no-such-player' });
    expect(p.portrait).toBe('nurse');
    room.locked = true;
    room.status = 'starting';
    expect(room.setPortrait(p.id, 'banker')).toMatchObject({ ok: false, code: 'wrong-phase' });
    expect(p.portrait).toBe('nurse');
  });
  it('suggests nothing secret: the public view carries just the id', () => {
    const room = make();
    joined(room, 'Ann', 'flapper');
    expect(room.publicView().players[0]).toEqual({ id: expect.any(String), name: 'Ann', connected: true, portrait: 'flapper' });
  });
  it('survives a snapshot round trip and repairs old or damaged entries', () => {
    const room = make();
    const a = joined(room, 'Ann', 'docker');
    joined(room, 'Bob', 'cabbie');
    const snap = JSON.parse(JSON.stringify(room.snapshot(null)));
    const back = new Room('ABCDEF', { joinBaseUrl: 'x' }, snap);
    expect(back.players.get(a.id)?.portrait).toBe('docker');
    delete snap.players[0].portrait;
    snap.players[1].portrait = 'detective';
    const repaired = new Room('ABCDEF', { joinBaseUrl: 'x' }, snap);
    for (const p of repaired.players.values()) expect(isPortraitId(p.portrait)).toBe(true);
  });
});
