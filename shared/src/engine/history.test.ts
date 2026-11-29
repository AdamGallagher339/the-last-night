import { describe, expect, it } from 'vitest';
import type { RoleId } from '../roles/registry';
import { endGame, removePlayerFromGame } from './admin';
import { advance, submitAction } from './advance';
import type { GameAction } from './actions';
import type { GameState } from './state';
import { makeGame } from './testkit';
import { privateView, publicView } from './views';

// p1,p2 mafia · p3 detective · p4 doctor · p5..p7 civilians
const R7: RoleId[] = ['mafia', 'mafia', 'detective', 'doctor', 'civilian', 'civilian', 'civilian'];
const R5: RoleId[] = ['mafia', 'detective', 'doctor', 'civilian', 'civilian'];
const act = (s: GameState, id: string, a: GameAction) => {
  const r = submitAction(s, id, a, 0);
  if (!r.ok) throw new Error(`${a.type} by ${id}: ${r.code}`);
  return r.state;
};
const to = (s: GameState, phase: string) => {
  for (let i = 0; i < 30 && s.phase !== phase; i++) s = advance(s, 0);
  expect(s.phase).toBe(phase);
  return s;
};
const lockKill = (s: GameState, target: string, mafia = ['p1', 'p2']) => {
  for (const m of mafia) s = act(s, m, { type: 'mafia:pick', targetId: target });
  for (const m of mafia) s = act(s, m, { type: 'mafia:confirm' });
  return s;
};
const vote = (s: GameState, votes: Record<string, string>) => {
  for (const [v, t] of Object.entries(votes)) s = act(s, v, { type: 'vote:cast', targetId: t });
  return s;
};
const voting = () => to(to(makeGame(R7), 'discussion'), 'voting');

describe('history: nights', () => {
  it('records a kill with the detective result', () => {
    let s = to(makeGame(R7), 'mafia');
    s = lockKill(s, 'p5');
    s = to(s, 'detective');
    s = act(s, 'p3', { type: 'detective:investigate', targetId: 'p1' });
    s = to(s, 'morning');
    expect(s.history).toEqual([
      {
        kind: 'night',
        night: 1,
        target: 'p5',
        protect: null,
        investigation: { targetId: 'p1', targetName: 'Name1', kind: 'verdict', text: 'MAFIA' },
        outcome: { kind: 'killed', playerId: 'p5' },
      },
    ]);
  });

  it('records a save with the Doctor protection', () => {
    let s = to(makeGame(R7), 'mafia');
    s = lockKill(s, 'p5');
    s = to(s, 'doctor');
    s = act(s, 'p4', { type: 'doctor:protect', targetId: 'p5' });
    s = to(s, 'morning');
    expect(s.history[0]).toMatchObject({ kind: 'night', target: 'p5', protect: 'p5', investigation: null, outcome: { kind: 'saved' } });
  });

  it('records a quiet night when the Mafia never agree', () => {
    const s = to(makeGame(R7), 'morning');
    expect(s.history[0]).toMatchObject({ kind: 'night', night: 1, target: null, outcome: { kind: 'quiet' } });
  });

  it('appends one entry per night with the day between', () => {
    let s = voting();
    s = vote(s, { p1: 'p5', p2: 'p5', p3: 'p5', p4: 'p5', p6: 'p5', p7: 'p6', p5: 'p6' });
    s = to(s, 'elimination');
    s = to(s, 'morning');
    expect(s.history.map((e) => [e.kind, e.night])).toEqual([['night', 1], ['day', 1], ['night', 2]]);
  });
});

describe('history: days', () => {
  it('records the closed round and the eliminated player', () => {
    let s = voting();
    s = vote(s, { p1: 'p5', p2: 'p5', p3: 'p5', p4: 'p5', p6: 'p5', p7: 'p6', p5: 'p6' });
    s = to(s, 'elimination');
    const day = s.history.at(-1)!;
    expect(day).toMatchObject({ kind: 'day', night: 1, eliminatedId: 'p5' });
    expect(day.kind === 'day' && day.rounds).toHaveLength(1);
    expect(day.kind === 'day' && day.rounds[0]!.tally[0]).toEqual({ playerId: 'p5', count: 5 });
  });

  it('records a tie, its runoff and the result in one day entry', () => {
    let s = voting();
    s = vote(s, { p1: 'p5', p2: 'p5', p3: 'p5', p4: 'p6', p7: 'p6', p5: 'p6', p6: 'p4' }); // p5:3 p6:3 p4:1 → tie
    expect(s.phase).toBe('runoff');
    expect(s.history.filter((e) => e.kind === 'day')).toHaveLength(0); // nothing until the day ends
    s = vote(s, { p1: 'p5', p2: 'p5', p3: 'p5', p4: 'p6', p7: 'p6', p5: 'p6', p6: 'p5' });
    s = to(s, 'elimination');
    const day = s.history.at(-1)!;
    expect(day.kind === 'day' && day.rounds.map((r) => r.round)).toEqual(['main', 'runoff']);
    expect(day.kind === 'day' && day.eliminatedId).toMatch(/^p[56]$/);
  });

  it('records no elimination when nobody votes', () => {
    const s = to(voting(), 'elimination');
    expect(s.history.at(-1)).toMatchObject({ kind: 'day', eliminatedId: null });
  });

  it('keeps the rounds after the next night clears voteRounds', () => {
    let s = voting();
    s = vote(s, { p1: 'p5', p2: 'p5', p3: 'p5', p4: 'p5', p6: 'p5', p7: 'p6', p5: 'p6' });
    s = to(to(s, 'elimination'), 'mafia');
    expect(s.voteRounds).toEqual([]);
    const day = s.history.find((e) => e.kind === 'day')!;
    expect(day.kind === 'day' && day.rounds).toHaveLength(1);
  });
});

describe('history: admin events', () => {
  it('records a removed player and an early end', () => {
    let s = to(makeGame(R7), 'discussion');
    s = { ...s, players: s.players.map((p) => (p.id === 'p6' ? { ...p, connected: false } : p)) };
    const r = removePlayerFromGame(s, 'p6', 0);
    if (!r.ok) throw new Error(r.code);
    expect(r.state.history.at(-1)).toEqual({ kind: 'removed', night: 1, playerId: 'p6', name: 'Name6' });
    const e = endGame(r.state, 0);
    if (!e.ok) throw new Error(e.code);
    expect(e.state.history.at(-1)).toEqual({ kind: 'ended', night: 1 });
  });

  it('removing an already dead player records nothing', () => {
    let s = to(makeGame(R7), 'discussion');
    s = { ...s, players: s.players.map((p) => (p.id === 'p6' ? { ...p, alive: false, connected: false } : p)) };
    const r = removePlayerFromGame(s, 'p6', 0);
    if (!r.ok) throw new Error(r.code);
    expect(r.state.history.map((e) => e.kind)).toEqual(['night']);
  });
});

describe('history: views', () => {
  it('is absent from every view until game over, then in summary.history only', () => {
    let s = to(makeGame(R5), 'mafia');
    s = lockKill(s, 'p4', ['p1']);
    s = to(s, 'morning');
    expect(s.history).toHaveLength(1);
    expect(JSON.stringify(publicView(s))).not.toContain('history');
    for (const p of s.players) expect(JSON.stringify(privateView(s, p.id))).not.toContain('"history"');
    const over = endGame(s, 0);
    if (!over.ok) throw new Error(over.code);
    expect(publicView(over.state).summary!.history).toEqual(over.state.history);
    for (const p of over.state.players) expect(JSON.stringify(privateView(over.state, p.id))).not.toContain('"history"');
  });
});
