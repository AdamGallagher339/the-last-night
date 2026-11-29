import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearRoom, createRoom, hostLink, loadRoom, parseHostFragment, saveRoom } from './onlineRoom';

const room = { code: 'ABCDEF', hostToken: 'a'.repeat(64) };

beforeEach(() => localStorage.clear());

describe('host link', () => {
  it('puts the token in the fragment, never in the query string', () => {
    const link = hostLink('https://tln.onrender.com', room);
    expect(link).toBe(`https://tln.onrender.com/host#host=ABCDEF.${room.hostToken}`);
    expect(new URL(link).search).toBe('');
  });
  it('parses a fragment back, and rejects anything malformed', () => {
    expect(parseHostFragment(`#host=ABCDEF.${room.hostToken}`)).toEqual(room);
    expect(parseHostFragment('')).toBeNull();
    expect(parseHostFragment('#host=ABCDEF')).toBeNull();
    expect(parseHostFragment('#host=ABC DEF.xyz')).toBeNull();
    expect(parseHostFragment(`#other=ABCDEF.${room.hostToken}`)).toBeNull();
  });
});

describe('saved room', () => {
  it('round-trips through localStorage and can be cleared', () => {
    expect(loadRoom()).toBeNull();
    saveRoom(room);
    expect(loadRoom()).toEqual(room);
    clearRoom();
    expect(loadRoom()).toBeNull();
  });
  it('ignores corrupt data', () => {
    localStorage.setItem('tln.host', '{nope');
    expect(loadRoom()).toBeNull();
    localStorage.setItem('tln.host', JSON.stringify({ code: 1 }));
    expect(loadRoom()).toBeNull();
  });
  it('works without storage (blocked): nothing throws', () => {
    const blocked = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(loadRoom()).toBeNull();
    expect(() => saveRoom(room)).not.toThrow();
    blocked.mockRestore();
    set.mockRestore();
  });
});

describe('createRoom', () => {
  it('POSTs /api/rooms and returns the room', async () => {
    const f = vi.fn().mockResolvedValue(new Response(JSON.stringify(room), { status: 201 }));
    expect(await createRoom(f)).toEqual(room);
    expect(f).toHaveBeenCalledWith('/api/rooms', { method: 'POST' });
  });
  it('surfaces the server message when refused', async () => {
    const f = vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: 'Too many new rooms' }), { status: 429 }));
    await expect(createRoom(f)).rejects.toThrow('Too many new rooms');
  });
});
