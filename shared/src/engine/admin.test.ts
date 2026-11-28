import { describe, expect, it } from 'vitest';
import type { RoleId } from '../roles/registry';
import {
  cancelAction,
  endGame,
  forceAdvance,
  pauseGame,
  removePlayerFromGame,
  restartPhase,
  resumeGame,
  skipCinematic,
} from './admin';
import { advance, submitAction } from './advance';
import type { GameState } from './state';
import { makeGame } from './testkit';
import { publicView } from './views';

// p1,p2 mafia · p3 detective · p4 doctor · p5..p7 civilians
const R7: RoleId[] = ['mafia', 'mafia', 'detective', 'doctor', 'civilian', 'civilian', 'civilian'];
const R5: RoleId[] = ['mafia', 'detective', 'doctor', 'civilian', 'civilian'];

const to = (s: GameState, phase: string, now = 0): GameState => {
  for (let i = 0; i < 30 && s.phase !== phase; i++) s = advance(s, now);
  expect(s.phase).toBe(phase);
  return s;
};
const ok = <T extends { ok: boolean }>(r: T): Extract<T, { ok: true }> => {
  if (!r.ok) throw new Error(JSON.stringify(r));
  return r as Extract<T, { ok: true }>;
};
const over = (s: GameState): GameState => ok(endGame(s, 0)).state;
const act = (s: GameState, id: string, a: Parameters<typeof submitAction>[2]) => ok(submitAction(s, id, a, 0)).state;
const disconnect = (s: GameState, id: string): GameState => ({ ...s, players: s.players.map((p) => (p.id === id ? { ...p, connected: false } : p)) });

describe('pause / resume', () => {
  it('freezes at pausedAt and resume shifts endsAt by the paused time', () => {
    const s = makeGame(R7, 'normal', 0); // intro ends at 24_000
    const p = ok(pauseGame(s, 5_000)).state;
    expect(p.paused).toBe(true);
    expect(p.pausedAt).toBe(5_000);
    expect(p.endsAt).toBe(24_000);
    const r = ok(resumeGame(p, 9_000)).state;
    expect(r.paused).toBe(false);
    expect(r.pausedAt).toBeNull();
    expect(r.endsAt).toBe(28_000); // 19 s were left at the pause
  });
  it('public view carries paused + pausedAt', () => {
    const p = ok(pauseGame(makeGame(R7, 'normal', 0), 5_000)).state;
    expect(publicView(p)).toMatchObject({ paused: true, pausedAt: 5_000 });
    expect(publicView(makeGame(R7)).pausedAt).toBeNull();
  });
  it('rejects a double pause, resume when not paused, and pause outside a running game', () => {
    const s = makeGame(R7, 'normal', 0);
    const p = ok(pauseGame(s, 1)).state;
    expect(pauseGame(p, 2)).toMatchObject({ ok: false, code: 'wrong-phase' });
    expect(resumeGame(s, 2)).toMatchObject({ ok: false, code: 'wrong-phase' });
    expect(pauseGame(over(s), 2)).toMatchObject({ ok: false });
  });
  it('rejects player actions and chat while paused, and a vote cannot end the phase', () => {
    let s = to(makeGame(R7, 'normal', 0), 'mafia');
    const p = ok(pauseGame(s, 1)).state;
    expect(submitAction(p, 'p1', { type: 'mafia:pick', targetId: 'p5' }, 2)).toMatchObject({ ok: false, code: 'paused' });
    expect(submitAction(p, 'p1', { type: 'mafia:chat', text: 'hi' }, 2)).toMatchObject({ ok: false, code: 'paused' });
    s = to(makeGame(R7, 'normal', 0), 'voting');
    const pv = ok(pauseGame(s, 1)).state;
    expect(submitAction(pv, 'p1', { type: 'vote:cast', targetId: 'p5' }, 2)).toMatchObject({ ok: false, code: 'paused' });
  });
  it('a paused state does not advance on its own and does not mutate its input', () => {
    const s = makeGame(R7, 'normal', 0);
    const before = JSON.stringify(s);
    ok(pauseGame(s, 5));
    expect(JSON.stringify(s)).toBe(before);
  });
});

describe('restartPhase', () => {
  it('clears mafia picks, confirmations, chat and the lock, and restarts the timer', () => {
    let s = to(makeGame(R7, 'normal', 0), 'mafia');
    s = act(s, 'p1', { type: 'mafia:chat', text: 'plan' });
    s = act(s, 'p1', { type: 'mafia:pick', targetId: 'p5' });
    const r = ok(restartPhase(s, 50_000)).state;
    expect(r.phase).toBe('mafia');
    expect(r.night.picks).toEqual({});
    expect(r.night.chat).toEqual([]);
    expect(r.night.confirmed).toEqual([]);
    expect(r.night.lockedTarget).toBeNull();
    expect(r.endsAt).toBe(80_000);
  });
  it('clears a locked kill (even though the phase had ended early in practice, a locked state resets)', () => {
    let s = to(makeGame(R7, 'normal', 0), 'mafia');
    s = { ...s, night: { ...s.night, lockedTarget: 'p5', picks: { p1: 'p5', p2: 'p5' }, confirmed: ['p1', 'p2'] } };
    expect(ok(restartPhase(s, 0)).state.night.lockedTarget).toBeNull();
  });
  it('clears the doctor protection and the detective result of their own phase only', () => {
    let s = to(makeGame(R7, 'normal', 0), 'doctor');
    s = act(s, 'p4', { type: 'doctor:protect', targetId: 'p4' });
    expect(ok(restartPhase(s, 0)).state.night.protect).toBeNull();
    s = to(s, 'detective');
    s = act(s, 'p3', { type: 'detective:investigate', targetId: 'p1' });
    const r = ok(restartPhase(s, 0)).state;
    expect(r.night.investigation).toBeNull();
    expect(r.night.protect).toBe('p4'); // the Doctor's earlier phase is untouched
  });
  it('clears ballots of the vote round in progress', () => {
    let s = to(makeGame(R7, 'normal', 0), 'voting');
    s = act(s, 'p1', { type: 'vote:cast', targetId: 'p5' });
    expect(Object.keys(s.ballots)).toHaveLength(1);
    const r = ok(restartPhase(s, 7)).state;
    expect(r.ballots).toEqual({});
    expect(r.phase).toBe('voting');
    expect(r.endsAt).toBe(7 + 60_000);
  });
  it('restarts only the timer in a cinematic phase, and stays paused if paused', () => {
    const s = to(makeGame(R7, 'normal', 0), 'nightfall');
    const p = ok(pauseGame(s, 1_000)).state;
    const r = ok(restartPhase(p, 4_000)).state;
    expect(r.paused).toBe(true);
    expect(r.pausedAt).toBe(4_000);
    expect(r.endsAt).toBe(10_000);
  });
  it('is refused in the lobby/gameOver', () => {
    expect(restartPhase(over(makeGame(R7)), 0)).toMatchObject({ ok: false });
  });
});

describe('skipCinematic', () => {
  it.each([
    ['intro', 'nightfall'],
    ['nightfall', 'mafia'],
    ['morning', 'discussion'],
    ['elimination', 'nightfall'],
  ] as const)('skips %s → %s', (phase, next) => {
    let s = makeGame(R7, 'normal', 0);
    if (phase === 'morning') s = to(s, 'morning');
    if (phase === 'elimination') s = to(s, 'elimination');
    if (phase === 'nightfall') s = to(s, 'nightfall');
    expect(s.phase).toBe(phase);
    expect(ok(skipCinematic(s, 0)).state.phase).toBe(next);
  });
  it.each(['mafia', 'doctor', 'detective', 'discussion', 'voting'] as const)('refuses an interactive phase (%s)', (phase) => {
    expect(skipCinematic(to(makeGame(R7, 'normal', 0), phase), 0)).toMatchObject({ ok: false, code: 'wrong-phase' });
  });
  it('stays paused when skipping while paused', () => {
    const p = ok(pauseGame(makeGame(R7, 'normal', 0), 100)).state;
    const r = ok(skipCinematic(p, 5_000)).state;
    expect(r.phase).toBe('nightfall');
    expect(r.paused).toBe(true);
    expect(r.pausedAt).toBe(5_000);
    expect(r.endsAt).toBe(11_000);
  });
});

describe('forceAdvance / cancelAction', () => {
  it('force-advances any running phase through the engine (no kill when mafia did not lock)', () => {
    let s = to(makeGame(R7, 'normal', 0), 'mafia');
    s = ok(forceAdvance(s, 0)).state;
    expect(s.phase).toBe('doctor');
    expect(s.night.lockedTarget).toBeNull();
    expect(ok(forceAdvance(to(makeGame(R7, 'normal', 0), 'voting'), 0)).state.phase).toBe('elimination');
  });
  it('is refused in the lobby/gameOver', () => {
    expect(forceAdvance(over(makeGame(R7)), 0)).toMatchObject({ ok: false });
  });
  it('cancelAction ends a night action phase exactly like a timeout, and gives the same result for all three', () => {
    for (const phase of ['mafia', 'doctor', 'detective'] as const) {
      const s = to(makeGame(R7, 'normal', 0), phase);
      expect(ok(cancelAction(s, 1)).state).toEqual(advance(s, 1));
    }
    // identical failure wording outside a night action phase
    const msgs = (['intro', 'discussion', 'voting'] as const).map((p) => (cancelAction(to(makeGame(R7, 'normal', 0), p), 0) as { message: string }).message);
    expect(new Set(msgs).size).toBe(1);
  });
  it('cancelAction keeps a Mafia pick that was already locked', () => {
    let s = to(makeGame(R7, 'normal', 0), 'mafia');
    s = { ...s, night: { ...s.night, lockedTarget: 'p5' } };
    s = ok(cancelAction(s, 0)).state;
    expect(s.night.lockedTarget).toBe('p5');
  });
});

describe('removePlayerFromGame', () => {
  it('refuses a connected player and an unknown one', () => {
    const s = to(makeGame(R7, 'normal', 0), 'discussion');
    expect(removePlayerFromGame(s, 'p5', 0)).toMatchObject({ ok: false, code: 'forbidden' });
    expect(removePlayerFromGame(s, 'ghost', 0)).toMatchObject({ ok: false, code: 'no-such-player' });
  });
  it('kills a living disconnected player silently: no morning outcome, no elimination, no win yet', () => {
    const s = disconnect(to(makeGame(R7, 'normal', 0), 'discussion'), 'p5');
    const r = ok(removePlayerFromGame(s, 'p5', 0));
    expect(r.name).toBe('Name5');
    expect(r.state.players.find((p) => p.id === 'p5')!.alive).toBe(false);
    expect(r.state.phase).toBe('discussion');
    expect(r.state.eliminatedId).toBeNull();
    expect(r.state.morning).toEqual(s.morning);
    expect(publicView(r.state).players.find((p) => p.id === 'p5')).toMatchObject({ alive: false });
  });
  it('removing a dead disconnected player changes nothing else', () => {
    let s = to(makeGame(R7, 'normal', 0), 'discussion');
    s = { ...s, players: s.players.map((p) => (p.id === 'p5' ? { ...p, alive: false, connected: false } : p)) };
    const r = ok(removePlayerFromGame(s, 'p5', 0));
    expect(r.state.phase).toBe('discussion');
  });
  it('removing the last living Mafia ends the game with a Town win', () => {
    const s = disconnect(to(makeGame(R5, 'normal', 0), 'discussion'), 'p1');
    const r = ok(removePlayerFromGame(s, 'p1', 0)).state;
    expect(r.phase).toBe('gameOver');
    expect(r.winner).toBe('town');
    expect(r.endsAt).toBeNull();
  });
  it('removing Town players until parity ends the game with a Mafia win', () => {
    let s = to(makeGame(R5, 'normal', 0), 'discussion');
    for (const id of ['p3', 'p4', 'p5']) s = disconnect(s, id);
    s = ok(removePlayerFromGame(s, 'p4', 0)).state;
    s = ok(removePlayerFromGame(s, 'p5', 0)).state;
    expect(s.phase).toBe('discussion'); // 1 mafia vs detective + doctor
    s = ok(removePlayerFromGame(s, 'p3', 0)).state;
    expect(s.winner).toBe('mafia'); // 1 vs 1
  });
  it('during the Mafia phase: drops their pick and recomputes the lock for the rest', () => {
    let s = to(makeGame(R7, 'normal', 0), 'mafia');
    s = act(s, 'p1', { type: 'mafia:pick', targetId: 'p5' });
    s = act(s, 'p2', { type: 'mafia:pick', targetId: 'p5' });
    s = act(s, 'p1', { type: 'mafia:confirm' });
    s = disconnect(s, 'p2');
    const r = ok(removePlayerFromGame(s, 'p2', 0)).state;
    expect(r.night.picks).toEqual({ p1: 'p5' });
    expect(r.night.lockedTarget).toBe('p5'); // p1 is the only living Mafia and had confirmed
    expect(r.phase).toBe('doctor'); // the kill is locked → the phase completes as usual
  });
  it('removing a player the Mafia targeted clears that pick and any lock on them', () => {
    let s = to(makeGame(R7, 'normal', 0), 'mafia');
    s = act(s, 'p1', { type: 'mafia:pick', targetId: 'p5' });
    s = disconnect(s, 'p5');
    const r = ok(removePlayerFromGame(s, 'p5', 0)).state;
    expect(r.night.picks).toEqual({});
    expect(r.night.lockedTarget).toBeNull();
  });
  it('during voting: drops their ballot and ballots cast for them, and may complete the vote', () => {
    let s = to(makeGame(R5, 'normal', 0), 'voting'); // p1 mafia, p2 det, p3 doc, p4/p5 civ
    s = act(s, 'p1', { type: 'vote:cast', targetId: 'p5' });
    s = act(s, 'p2', { type: 'vote:cast', targetId: 'p5' });
    s = act(s, 'p3', { type: 'vote:cast', targetId: 'p4' });
    s = disconnect(s, 'p5');
    const r = ok(removePlayerFromGame(s, 'p5', 0)).state;
    expect(r.ballots).toEqual({ p3: 'p4' });
    expect(r.voteCandidates).not.toContain('p5');
    expect(r.phase).toBe('voting');
  });
  it('removing the only player who had yet to vote completes the vote', () => {
    let s = to(makeGame(R5, 'normal', 0), 'voting');
    for (const [v, t] of [['p1', 'p4'], ['p2', 'p4'], ['p3', 'p4'], ['p4', 'p1']] as const) s = act(s, v, { type: 'vote:cast', targetId: t });
    s = disconnect(s, 'p5');
    const r = ok(removePlayerFromGame(s, 'p5', 0)).state;
    expect(r.phase).toBe('elimination');
    expect(r.eliminatedId).toBe('p4');
  });
  it('is refused in the lobby-like gameOver', () => {
    const s = disconnect(over(makeGame(R7, 'normal', 0)), 'p5');
    expect(removePlayerFromGame(s, 'p5', 0)).toMatchObject({ ok: false });
  });
});

describe('endGame', () => {
  it('ends immediately with no winner, a summary, and no timer; works while paused', () => {
    const s = ok(pauseGame(to(makeGame(R7, 'normal', 0), 'voting'), 1)).state;
    const e = ok(endGame(s, 5)).state;
    expect(e.phase).toBe('gameOver');
    expect(e.winner).toBeNull();
    expect(e.endsAt).toBeNull();
    expect(e.paused).toBe(false);
    const view = publicView(e);
    expect(view.winner).toBeNull();
    expect(view.summary!.players).toHaveLength(7);
  });
  it('is refused when the game is already over, and actions after the end are rejected', () => {
    const e = ok(endGame(makeGame(R7, 'normal', 0), 0)).state;
    expect(endGame(e, 1)).toMatchObject({ ok: false });
    expect(pauseGame(e, 1)).toMatchObject({ ok: false });
    expect(forceAdvance(e, 1)).toMatchObject({ ok: false });
    expect(submitAction(e, 'p1', { type: 'vote:cast', targetId: 'p5' }, 1)).toMatchObject({ ok: false });
  });
});

describe('viewClock', () => {
  it('is the pause moment while paused and the real clock otherwise', async () => {
    const { viewClock } = await import('./views');
    const run = publicView(makeGame(R7, 'normal', 0));
    expect(viewClock(run, 777)).toBe(777);
    expect(viewClock(publicView(ok(pauseGame(makeGame(R7, 'normal', 0), 5)).state), 777)).toBe(5);
  });
});
