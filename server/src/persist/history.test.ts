import { describe, expect, it } from 'vitest';
import { advance, createGame, isPortraitId } from '@tln/shared';
import { parseSnapshot, type RoomSnapshot } from './types';

const snapWith = (game: unknown): string =>
  JSON.stringify({
    v: 1, code: 'AAAAAA', status: 'lobby', locked: true, settings: { difficulty: 'normal' },
    hostTokenHash: 'h'.repeat(64), players: [{ id: 'p1', name: 'Ann', tokenHash: 't'.repeat(64) }], game,
  } satisfies Omit<RoomSnapshot, 'game'> & { game: unknown });

const game = () => {
  let s = createGame({ players: ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, name: id })), difficulty: 'normal', now: 0 });
  for (let i = 0; i < 6; i++) s = advance(s, 0); // intro → … → morning: one night recorded
  return s;
};

describe('snapshots carry the Gazette history', () => {
  it('keeps the history of a running game through save and load', () => {
    const g = game();
    expect(g.history).toHaveLength(1);
    expect(parseSnapshot(snapWith(g))!.game!.history).toEqual(g.history);
  });

  it('gives a game saved before the Gazette existed an empty history, so the engine can keep appending', () => {
    const { history: _history, ...old } = game();
    const restored = parseSnapshot(snapWith(old))!.game!;
    expect(restored.history).toEqual([]);
    expect(advance(restored, 0).history).toBeDefined();
  });
});

describe('snapshots carry portraits', () => {
  it('keeps the players\' portraits through save and load', () => {
    const g = createGame({ players: ['a', 'b', 'c', 'd', 'e'].map((id, i) => ({ id, name: id, portrait: (['nurse', 'banker', 'docker', 'sailor', 'singer'] as const)[i] })), difficulty: 'normal', now: 0 });
    expect(parseSnapshot(snapWith(g))!.game!.players.map((p) => p.portrait)).toEqual(['nurse', 'banker', 'docker', 'sailor', 'singer']);
  });

  it('repairs a game saved before portraits (or with an off-list id) with allow-listed ones', () => {
    const g = game();
    const old = { ...g, players: g.players.map((p, i) => ({ ...p, portrait: i === 0 ? 'detective' : undefined })) };
    const restored = parseSnapshot(snapWith(old))!.game!;
    for (const p of restored.players) expect(isPortraitId(p.portrait)).toBe(true);
  });
});
