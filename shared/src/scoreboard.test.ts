import { describe, expect, it } from 'vitest';
import type { GameSummary } from './engine/views';
import { EMPTY_SCOREBOARD, POINTS, parseScoreboard, pickHighlight, rankedRows, recordGame } from './scoreboard';

const players: GameSummary['players'] = [
  { id: 'a', name: 'Sal', role: 'mafia', team: 'mafia', alive: false },
  { id: 'b', name: 'Rosa', role: 'civilian', team: 'town', alive: true },
  { id: 'c', name: 'Vera', role: 'detective', team: 'town', alive: true },
  { id: 'd', name: 'Doc', role: 'doctor', team: 'town', alive: false },
  { id: 'e', name: 'Tony', role: 'civilian', team: 'town', alive: false },
];
const verdict = (targetId: string, targetName: string, text: string) => ({ targetId, targetName, kind: 'verdict' as const, text });
const night = (n: number, over: Partial<Extract<GameSummary['history'][number], { kind: 'night' }>> = {}): GameSummary['history'][number] => ({
  kind: 'night', night: n, target: null, protect: null, investigation: null, outcome: { kind: 'quiet' }, ...over,
});
const day = (n: number, votes: [string, string | null][], eliminatedId: string | null = null): GameSummary['history'][number] => ({
  kind: 'day', night: n, eliminatedId,
  rounds: [{ round: 'main', votes: votes.map(([voterId, votedFor]) => ({ voterId, votedFor })), tally: [], outcome: { kind: 'none' } }],
});
const summary = (history: GameSummary['history'] = []): GameSummary => ({ players, history });

describe('recordGame scoring', () => {
  it('gives every winner a win, survivors a bonus, losers nothing', () => {
    const b = recordGame(EMPTY_SCOREBOARD, summary(), 'town');
    const row = (id: string) => b.rows.find((r) => r.id === id)!;
    expect(b.games).toBe(1);
    expect(row('b')).toMatchObject({ games: 1, wins: 1, points: POINTS.win + POINTS.survivor });
    expect(row('d')).toMatchObject({ wins: 1, points: POINTS.win });
    expect(row('a')).toMatchObject({ games: 1, wins: 0, points: 0 });
  });

  it('does not count a game with no winner and never mutates its input', () => {
    const before = structuredClone(EMPTY_SCOREBOARD);
    expect(recordGame(EMPTY_SCOREBOARD, summary(), null)).toEqual(before);
    recordGame(EMPTY_SCOREBOARD, summary(), 'town');
    expect(EMPTY_SCOREBOARD).toEqual(before);
  });

  it('scores only players that are still present when a filter is given', () => {
    const b = recordGame(EMPTY_SCOREBOARD, summary(), 'town', new Set(['b', 'c']));
    expect(b.rows.map((r) => r.id).sort()).toEqual(['b', 'c']);
  });

  it('accumulates over games, keeps the latest name, and ranks by points, wins, name', () => {
    let b = recordGame(EMPTY_SCOREBOARD, summary(), 'town');
    b = recordGame(b, summary(), 'mafia');
    expect(b.games).toBe(2);
    expect(b.rows.find((r) => r.id === 'a')).toMatchObject({ games: 2, wins: 1, points: POINTS.win });
    const ranked = rankedRows(b);
    expect(ranked[0]!.id).toBe('b');
    expect(ranked.at(-1)!.points).toBeLessThanOrEqual(ranked[0]!.points);
  });
});

describe('pickHighlight', () => {
  it('names the Sharpest Detective when the Detective found the Mafia', () => {
    const h = pickHighlight(summary([night(1, { investigation: verdict('a', 'Sal', 'MAFIA') })]), 'town', 1);
    expect(h).toMatchObject({ game: 1, winner: 'town', title: 'Sharpest Detective', name: 'Vera' });
  });

  it('does not credit a Detective who only cleared townsfolk', () => {
    const h = pickHighlight(summary([night(1, { investigation: verdict('b', 'Rosa', 'NOT MAFIA') })]), 'town', 1);
    expect(h.title).not.toBe('Sharpest Detective');
  });

  it('falls back to Guardian Angel, then Most Suspected, then First to Fall', () => {
    const saved = pickHighlight(summary([night(1, { target: 'b', protect: 'b', outcome: { kind: 'saved' } })]), 'town', 1);
    expect(saved).toMatchObject({ title: 'Guardian Angel', name: 'Doc' });
    const suspected = pickHighlight(summary([day(1, [['b', 'e'], ['c', 'e'], ['d', 'a']])]), 'town', 1);
    expect(suspected).toMatchObject({ title: 'Most Suspected', name: 'Tony' });
    const fell = pickHighlight(summary([night(1, { target: 'e', outcome: { kind: 'killed', playerId: 'e' } })]), 'mafia', 1);
    expect(fell).toMatchObject({ title: 'First to Fall', name: 'Tony' });
  });

  it('avoids repeating the previous title when another is available', () => {
    const hist = [night(1, { investigation: verdict('a', 'Sal', 'MAFIA'), target: 'b', protect: 'b', outcome: { kind: 'saved' } })];
    expect(pickHighlight(summary(hist), 'town', 2, 'Sharpest Detective').title).toBe('Guardian Angel');
    expect(pickHighlight(summary(hist), 'town', 2).title).toBe('Sharpest Detective');
  });

  it('always returns something, even for an empty history', () => {
    expect(pickHighlight(summary(), 'mafia', 3).title).toBeTruthy();
  });

  it('is recorded with the game and kept to a short list', () => {
    let b = EMPTY_SCOREBOARD;
    for (let i = 0; i < 15; i++) b = recordGame(b, summary(), 'town');
    expect(b.games).toBe(15);
    expect(b.highlights.length).toBeLessThanOrEqual(10);
    expect(b.highlights.at(-1)!.game).toBe(15);
  });
});

describe('parseScoreboard', () => {
  it('returns an empty board for junk', () => {
    for (const junk of [undefined, null, 5, 'x', [], { games: 'many' }]) expect(parseScoreboard(junk)).toEqual(EMPTY_SCOREBOARD);
  });
  it('round-trips a real board and drops damaged rows and highlights', () => {
    const b = recordGame(EMPTY_SCOREBOARD, summary([night(1, { investigation: verdict('a', 'Sal', 'MAFIA') })]), 'town');
    expect(parseScoreboard(JSON.parse(JSON.stringify(b)))).toEqual(b);
    const bad = { ...b, rows: [...b.rows, { id: 1, name: 'x' }, { id: 'z', name: 'Z', games: -3, wins: 'a', points: 1.5 }], highlights: [...b.highlights, { nope: true }] };
    expect(parseScoreboard(bad)).toEqual(b);
  });
});
