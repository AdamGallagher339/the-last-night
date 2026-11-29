import { describe, expect, it } from 'vitest';
import { buildGazette } from './gazette';
import type { VoteRound } from './state';
import type { GameSummary } from './views';

const players: GameSummary['players'] = [
  { id: 'a', name: 'Sal', role: 'mafia', team: 'mafia', alive: false },
  { id: 'b', name: 'Rosa', role: 'civilian', team: 'town', alive: true },
  { id: 'c', name: 'Vera', role: 'detective', team: 'town', alive: true },
  { id: 'd', name: 'Doc', role: 'doctor', team: 'town', alive: true },
];
const round = (r: 'main' | 'runoff', tally: [string, number][], outcome: VoteRound['outcome']): VoteRound => ({
  round: r,
  votes: [],
  tally: tally.map(([playerId, count]) => ({ playerId, count })),
  outcome,
});
const summary = (history: GameSummary['history']): GameSummary => ({ players, history });

describe('buildGazette', () => {
  it('has the masthead, date line and a headline per winner', () => {
    expect(buildGazette(summary([]), 'town')).toMatchObject({ masthead: 'The Blackwood Gazette', dateLine: 'Final Edition', headline: 'MAFIA ROUTED' });
    expect(buildGazette(summary([]), 'mafia').headline).toBe('THE FAMILY TAKES BLACKWOOD');
    expect(buildGazette(summary([]), null).headline).toBe('THE STORY ENDS UNFINISHED');
  });

  it('writes a saved night with the Detective result', () => {
    const g = buildGazette(
      summary([{ kind: 'night', night: 2, target: 'b', protect: 'b', investigation: { targetId: 'a', targetName: 'Sal', kind: 'verdict', text: 'MAFIA' }, outcome: { kind: 'saved' } }]),
      'town',
    );
    expect(g.items).toHaveLength(1);
    expect(g.items[0]).toMatchObject({ label: 'Night 2', kind: 'night' });
    expect(g.items[0]!.text).toBe('The Family came for Rosa. The Doctor stood guard at the door and Rosa lived. The Detective looked into Sal and found: MAFIA.');
  });

  it('writes a killed night, a quiet night, and a Doctor watching someone else', () => {
    const killed = buildGazette(summary([{ kind: 'night', night: 1, target: 'b', protect: 'c', investigation: null, outcome: { kind: 'killed', playerId: 'b' } }]), 'mafia');
    expect(killed.items[0]!.text).toBe('The Family came for Rosa. The Doctor watched over Vera, but Rosa did not see the morning.');
    const unprotected = buildGazette(summary([{ kind: 'night', night: 1, target: 'b', protect: null, investigation: null, outcome: { kind: 'killed', playerId: 'b' } }]), 'mafia');
    expect(unprotected.items[0]!.text).toBe('The Family came for Rosa. Rosa did not see the morning.');
    const quiet = buildGazette(summary([{ kind: 'night', night: 3, target: null, protect: null, investigation: null, outcome: { kind: 'quiet' } }]), 'town');
    expect(quiet.items[0]!.text).toBe('The Family could not agree. The night passed in silence.');
  });

  it('writes a detective clue after the sentence it comes with', () => {
    const g = buildGazette(
      summary([{ kind: 'night', night: 1, target: null, protect: null, investigation: { targetId: 'a', targetName: 'Sal', kind: 'clue', text: 'Sal was not home when the detective searched their house.' }, outcome: { kind: 'quiet' } }]),
      'town',
    );
    expect(g.items[0]!.text).toContain('The Detective looked into Sal. Sal was not home when the detective searched their house.');
  });

  it('writes days: an elimination with votes, a runoff, a stalemate', () => {
    const g = buildGazette(
      summary([
        { kind: 'day', night: 2, rounds: [round('main', [['a', 5], ['b', 2]], { kind: 'eliminated', playerId: 'a' })], eliminatedId: 'a' },
        {
          kind: 'day',
          night: 3,
          rounds: [round('main', [['b', 3], ['c', 3]], { kind: 'runoff', candidates: ['b', 'c'] }), round('runoff', [['b', 4], ['c', 1]], { kind: 'eliminated', playerId: 'b' })],
          eliminatedId: 'b',
        },
        { kind: 'day', night: 4, rounds: [round('main', [], { kind: 'none' })], eliminatedId: null },
      ]),
      'mafia',
    );
    expect(g.items.map((i) => i.label)).toEqual(['Day 2', 'Day 3', 'Day 4']);
    expect(g.items[0]!.text).toBe('The town voted out Sal (Mafia), 5 votes to 2.');
    expect(g.items[1]!.text).toBe('A tie sent the town to a runoff, and it voted out Rosa (Civilian), 4 votes to 1.');
    expect(g.items[2]!.text).toBe('The town could not agree. Nobody was voted out.');
  });

  it('writes the notices and uses 1 vote singular', () => {
    const g = buildGazette(
      summary([
        { kind: 'removed', night: 1, playerId: 'd', name: 'Doc' },
        { kind: 'day', night: 1, rounds: [round('main', [['a', 1]], { kind: 'eliminated', playerId: 'a' })], eliminatedId: 'a' },
        { kind: 'ended', night: 2 },
      ]),
      null,
    );
    expect(g.items.map((i) => i.kind)).toEqual(['note', 'day', 'note']);
    expect(g.items[0]!.text).toBe('Doc left Blackwood and was struck from the books.');
    expect(g.items[1]!.text).toContain('1 vote to 0');
    expect(g.items[2]!.text).toBe('The host called time. The story ends unfinished.');
  });

  it('gives every item a unique id', () => {
    const g = buildGazette(summary([{ kind: 'ended', night: 1 }, { kind: 'ended', night: 1 }]), null);
    expect(new Set(g.items.map((i) => i.id)).size).toBe(2);
  });
});
