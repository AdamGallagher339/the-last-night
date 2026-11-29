import { describe, expect, it } from 'vitest';
import type { GameSummary } from './engine/views';
import { EMPTY_SCOREBOARD, POINTS, parseScoreboard, pickHighlight, recordGame } from './scoreboard';

const players: GameSummary['players'] = [
  { id: 'a', name: 'Sal', role: 'mafia', team: 'mafia', alive: true },
  { id: 'b', name: 'Rosa', role: 'bodyguard', team: 'town', alive: false },
  { id: 'c', name: 'Vera', role: 'mayor', team: 'town', alive: true },
  { id: 'd', name: 'Joker', role: 'jester', team: 'neutral', alive: false },
  { id: 'e', name: 'Tony', role: 'civilian', team: 'town', alive: true },
];
const night = (over = {}): GameSummary['history'][number] => ({
  kind: 'night', night: 1, target: null, protect: null, investigation: null, outcome: { kind: 'quiet' }, ...over,
});

describe('scoreboard with the optional roles', () => {
  it('a Jester win scores for the Jester only', () => {
    const b = recordGame(EMPTY_SCOREBOARD, { players, history: [] }, 'jester');
    const row = (id: string) => b.rows.find((r) => r.id === id)!;
    expect(row('d')).toMatchObject({ wins: 1, points: POINTS.win }); // dead, so no survivor bonus
    for (const id of ['a', 'b', 'c', 'e']) expect(row(id)).toMatchObject({ games: 1, wins: 0, points: 0 });
    expect(b.highlights[0]).toMatchObject({ winner: 'jester', title: 'Fool of Blackwood', name: 'Joker' });
  });
  it('a Jester who loses scores nothing, and a town win never pays the Jester', () => {
    const b = recordGame(EMPTY_SCOREBOARD, { players: players.map((p) => (p.id === 'd' ? { ...p, alive: true } : p)), history: [] }, 'town');
    expect(b.rows.find((r) => r.id === 'd')).toMatchObject({ wins: 0, points: 0 });
    expect(b.rows.find((r) => r.id === 'c')).toMatchObject({ wins: 1 });
  });
  it('rewards a Bodyguard sacrifice and a Mayor reveal as superlatives', () => {
    const sacrifice = night({ target: 'e', guard: 'e', outcome: { kind: 'killed', playerId: 'b' } });
    expect(pickHighlight({ players, history: [sacrifice] }, 'mafia', 1)).toMatchObject({ title: 'Ultimate Sacrifice', name: 'Rosa' });
    expect(pickHighlight({ players, history: [{ kind: 'reveal', night: 1, playerId: 'c' }] }, 'mafia', 1)).toMatchObject({ title: 'Voice of the Town', name: 'Vera' });
  });
  it('a stored Jester highlight survives re-validation', () => {
    const b = recordGame(EMPTY_SCOREBOARD, { players, history: [] }, 'jester');
    expect(parseScoreboard(JSON.parse(JSON.stringify(b)))).toEqual(b);
  });
});
