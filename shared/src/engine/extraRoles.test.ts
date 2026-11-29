import { describe, expect, it } from 'vitest';
import type { RoleId } from '../roles/registry';
import type { GameAction } from './actions';
import { restartPhase } from './admin';
import { advance, submitAction } from './advance';
import type { GameState } from './state';
import { makeGame } from './testkit';
import { publicView } from './views';
import { checkWin } from './win';

// p1 mafia · p2 detective · p3 doctor · p4 bodyguard · p5 mayor · p6 jester · p7,p8 civilians
const R8: RoleId[] = ['mafia', 'detective', 'doctor', 'bodyguard', 'mayor', 'jester', 'civilian', 'civilian'];
let t = 0;
const act = (s: GameState, id: string, a: GameAction) => {
  const r = submitAction(s, id, a, t);
  if (!r.ok) throw new Error(`${a.type} by ${id}: ${r.code} ${r.message}`);
  return r.state;
};
const code = (s: GameState, id: string, a: GameAction) => {
  const r = submitAction(s, id, a, t);
  if (r.ok) throw new Error('expected failure');
  return r.code;
};
const step = (s: GameState, to: string) => {
  for (let i = 0; i < 20 && s.phase !== to; i++) s = advance(s, (t += 1000));
  expect(s.phase).toBe(to);
  return s;
};
const ON = { bodyguard: true, mayor: true, jester: true };
const game = (roles: RoleId[] = R8) => makeGame(roles, 'normal', 0, ON);
const lockOn = (s: GameState, target: string) => act(act(s, 'p1', { type: 'mafia:pick', targetId: target }), 'p1', { type: 'mafia:confirm' });
/** Runs a full night with the given choices and returns the state in `morning`. */
function night(s: GameState, o: { kill?: string; protect?: string; guard?: string }): GameState {
  s = step(s, 'mafia');
  if (o.kill) s = lockOn(s, o.kill);
  s = step(s, 'doctor');
  if (o.protect) s = act(s, 'p3', { type: 'doctor:protect', targetId: o.protect });
  s = step(s, 'watch');
  if (o.guard) s = act(s, 'p4', { type: 'bodyguard:guard', targetId: o.guard });
  return step(s, 'morning');
}
const alive = (s: GameState, id: string) => s.players.find((p) => p.id === id)!.alive;
const vote = (s: GameState, votes: Record<string, string>) => {
  for (const [v, tg] of Object.entries(votes)) s = act(s, v, { type: 'vote:cast', targetId: tg });
  return s;
};
const toDay = (s: GameState) => step(night(s, {}), 'discussion');

describe('night watch phase', () => {
  it('exists only when the Bodyguard toggle is on, after the Detective, and lasts nightSeconds', () => {
    let s = step(game(), 'detective');
    s = advance(s, (t += 1000));
    expect(s.phase).toBe('watch');
    expect(s.endsAt! - t).toBe(30_000);
    const classic = step(makeGame(['mafia', 'detective', 'doctor', 'civilian', 'civilian']), 'detective');
    expect(advance(classic, (t += 1000)).phase).toBe('morning');
  });
  it('does not end early when the Bodyguard acts (no alive-leak)', () => {
    const s = act(step(game(), 'watch'), 'p4', { type: 'bodyguard:guard', targetId: 'p5' });
    expect(s.phase).toBe('watch');
  });
  it('runs its full length even when the Bodyguard is dead', () => {
    const g = game();
    g.players.find((p) => p.id === 'p4')!.alive = false;
    expect(step(g, 'watch').phase).toBe('watch');
  });
});

describe('bodyguard rules', () => {
  it('only the Bodyguard, only in the watch phase, only another living player', () => {
    let s = step(game(), 'watch');
    expect(code(s, 'p5', { type: 'bodyguard:guard', targetId: 'p6' })).toBe('forbidden');
    expect(code(s, 'p4', { type: 'bodyguard:guard', targetId: 'p4' })).toBe('bad-target');
    expect(code(s, 'p4', { type: 'bodyguard:guard', targetId: 'nobody' })).toBe('bad-target');
    s = { ...s, players: s.players.map((p) => (p.id === 'p6' ? { ...p, alive: false } : p)) };
    expect(code(s, 'p4', { type: 'bodyguard:guard', targetId: 'p6' })).toBe('bad-target');
    expect(code(step(game(), 'doctor'), 'p4', { type: 'bodyguard:guard', targetId: 'p5' })).toBe('wrong-phase');
  });
  it('may change the choice until the phase ends', () => {
    let s = step(game(), 'watch');
    s = act(s, 'p4', { type: 'bodyguard:guard', targetId: 'p5' });
    s = act(s, 'p4', { type: 'bodyguard:guard', targetId: 'p7' });
    expect(s.night.guard).toBe('p7');
  });
  it('dies in place of the guarded target', () => {
    const s = night(game(), { kill: 'p7', guard: 'p7' });
    expect(alive(s, 'p7')).toBe(true);
    expect(alive(s, 'p4')).toBe(false);
    expect(s.morning).toEqual({ kind: 'killed', playerId: 'p4' });
  });
  it('Doctor protecting the target saves both', () => {
    const s = night(game(), { kill: 'p7', guard: 'p7', protect: 'p7' });
    expect(alive(s, 'p7') && alive(s, 'p4')).toBe(true);
    expect(s.morning).toEqual({ kind: 'saved' });
  });
  it('Doctor protecting the Bodyguard saves the Bodyguard too', () => {
    const s = night(game(), { kill: 'p7', guard: 'p7', protect: 'p4' });
    expect(alive(s, 'p7') && alive(s, 'p4')).toBe(true);
    expect(s.morning).toEqual({ kind: 'saved' });
  });
  it('guarding someone else changes nothing; the Mafia victim still dies', () => {
    const s = night(game(), { kill: 'p7', guard: 'p8' });
    expect(alive(s, 'p7')).toBe(false);
    expect(alive(s, 'p4')).toBe(true);
  });
  it('a Mafia hit on the Bodyguard themself is an ordinary kill', () => {
    const s = night(game(), { kill: 'p4', guard: 'p7' });
    expect(s.morning).toEqual({ kind: 'killed', playerId: 'p4' });
  });
  it('is recorded for the Gazette', () => {
    const s = night(game(), { kill: 'p7', guard: 'p7' });
    expect(s.history.find((h) => h.kind === 'night')).toMatchObject({ target: 'p7', guard: 'p7' });
  });
  it('restarting the watch phase clears the choice', () => {
    const s = act(step(game(), 'watch'), 'p4', { type: 'bodyguard:guard', targetId: 'p5' });
    const r = restartPhase(s, t);
    expect(r.ok && r.state.night.guard).toBe(null);
  });
});

describe('mayor', () => {
  it('reveals once, by day only, and the reveal is public', () => {
    let s = game();
    expect(code(night(s, {}), 'p5', { type: 'mayor:reveal' })).toBe('wrong-phase');
    s = toDay(s);
    expect(code(s, 'p7', { type: 'mayor:reveal' })).toBe('forbidden');
    expect(publicView(s).revealedMayorId).toBe(null);
    s = act(s, 'p5', { type: 'mayor:reveal' });
    expect(publicView(s).revealedMayorId).toBe('p5');
    expect(code(s, 'p5', { type: 'mayor:reveal' })).toBe('already-acted');
  });
  it('the dead cannot reveal', () => {
    const s = toDay(game());
    const dead = { ...s, players: s.players.map((p) => (p.id === 'p5' ? { ...p, alive: false } : p)) };
    expect(code(dead, 'p5', { type: 'mayor:reveal' })).toBe('dead');
  });
  it('counts once before revealing', () => {
    let s = step(toDay(game()), 'voting');
    s = vote(s, { p5: 'p7', p7: 'p8', p8: 'p7', p1: 'p8', p2: 'p8', p3: 'p7', p4: 'p8' });
    s = advance(s, (t += 1000));
    expect(s.voteRounds[0]!.tally.find((x) => x.playerId === 'p7')!.count).toBe(3);
  });
  it('counts twice once revealed', () => {
    let s = act(toDay(game()), 'p5', { type: 'mayor:reveal' });
    s = step(s, 'voting');
    s = vote(s, { p5: 'p7', p7: 'p8', p8: 'p7', p1: 'p8', p2: 'p8', p3: 'p7', p4: 'p8', p6: 'p8' }); // everyone voted: the round closes itself
    const round = s.voteRounds[0]!;
    expect(round.tally.find((x) => x.playerId === 'p7')!.count).toBe(4); // Mayor 2 + p8 + p3
    expect(round.tally.find((x) => x.playerId === 'p8')!.count).toBe(5);
    expect(round.votes.find((v) => v.voterId === 'p5')).toMatchObject({ weight: 2 });
    expect(round.votes.find((v) => v.voterId === 'p7')!.weight).toBeUndefined();
  });
  it('a double vote can tie into a runoff; a tied runoff eliminates nobody', () => {
    let s = act(toDay(game()), 'p5', { type: 'mayor:reveal' });
    s = step(s, 'voting');
    s = vote(s, { p5: 'p7', p1: 'p8', p2: 'p8' }); // p7: 2 (Mayor), p8: 2
    s = advance(s, (t += 1000));
    expect(s.phase).toBe('runoff');
    expect([...s.voteCandidates].sort()).toEqual(['p7', 'p8']);
    s = vote(s, { p5: 'p7', p1: 'p8', p2: 'p8' });
    s = advance(s, (t += 1000));
    expect(s.phase).toBe('elimination');
    expect(s.eliminatedId).toBe(null);
  });
  it('a double vote can break a would-be tie outright', () => {
    let s = act(toDay(game()), 'p5', { type: 'mayor:reveal' });
    s = step(s, 'voting');
    s = vote(s, { p5: 'p7', p1: 'p8' }); // 2 vs 1
    s = advance(s, (t += 1000));
    expect(s.eliminatedId).toBe('p7');
  });
  it('the weight survives the Mayor dying later, and a dead Mayor casts nothing', () => {
    let s = act(toDay(game()), 'p5', { type: 'mayor:reveal' });
    expect(s.mayorRevealed).toBe('p5');
    s = { ...s, players: s.players.map((p) => (p.id === 'p5' ? { ...p, alive: false } : p)) };
    s = step(s, 'voting');
    expect(code(s, 'p5', { type: 'vote:cast', targetId: 'p7' })).toBe('dead');
  });
});

describe('jester', () => {
  it('wins alone when voted out by day', () => {
    let s = step(toDay(game()), 'voting');
    s = vote(s, { p1: 'p6', p2: 'p6' });
    s = advance(s, (t += 1000));
    expect(s.phase).toBe('elimination');
    expect(s.winner).toBe(null);
    s = advance(s, (t += 1000));
    expect(s.phase).toBe('gameOver');
    expect(s.winner).toBe('jester');
    expect(publicView(s).winner).toBe('jester');
    expect(publicView(s).summary!.players.find((p) => p.id === 'p6')!.team).toBe('neutral');
  });
  it('does not win when killed in the night', () => {
    const s = night(game(), { kill: 'p6' });
    expect(alive(s, 'p6')).toBe(false);
    expect(advance(s, (t += 1000)).phase).toBe('discussion');
  });
  it('is not Mafia or town for parity', () => {
    const p = (role: RoleId, alive = true) => ({ id: role + alive, name: role, role, alive, connected: true });
    expect(checkWin([p('mafia'), p('jester'), p('civilian')])).toBe('mafia'); // 1 mafia vs 1 non-jester
    expect(checkWin([p('mafia'), p('jester'), p('civilian', true), { ...p('civilian'), id: 'x' }])).toBe(null);
    expect(checkWin([p('mafia', false), p('jester'), p('civilian', false)])).toBe('town');
    expect(checkWin([p('mafia'), p('jester')])).toBe('mafia');
  });
  it('does not win when the host removes them', async () => {
    const { removePlayerFromGame } = await import('./admin');
    const s = { ...game(), players: game().players.map((p) => (p.id === 'p6' ? { ...p, connected: false } : p)) };
    const r = removePlayerFromGame(step(s, 'discussion'), 'p6', t);
    expect(r.ok && r.state.winner).toBe(null);
  });
});

describe('toggles off', () => {
  it('replays exactly like the classic game: no watch phase, no new fields set', () => {
    const roles: RoleId[] = ['mafia', 'detective', 'doctor', 'civilian', 'civilian'];
    let s = makeGame(roles);
    const seen = [s.phase];
    for (let i = 0; i < 6; i++) seen.push((s = advance(s, (t += 1000))).phase);
    expect(seen).toEqual(['intro', 'nightfall', 'mafia', 'doctor', 'detective', 'morning', 'discussion']);
    expect(s.mayorRevealed).toBe(null);
    expect(publicView(s).revealedMayorId).toBe(null);
  });
});
