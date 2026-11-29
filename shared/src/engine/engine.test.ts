import { describe, expect, it } from 'vitest';
import type { RoleId } from '../roles/registry';
import type { GameAction } from './actions';
import { advance, submitAction } from './advance';
import type { GameState } from './state';
import { makeGame } from './testkit';
import { privateView, publicView } from './views';
import { checkWin } from './win';

// p1,p2 mafia · p3 detective · p4 doctor · p5..p7 civilians
const R7: RoleId[] = ['mafia', 'mafia', 'detective', 'doctor', 'civilian', 'civilian', 'civilian'];
const R5: RoleId[] = ['mafia', 'detective', 'doctor', 'civilian', 'civilian'];
let t = 0;
const act = (s: GameState, id: string, a: GameAction) => {
  const r = submitAction(s, id, a, t);
  if (!r.ok) throw new Error(`${a.type} by ${id}: ${r.code} ${r.message}`);
  return r.state;
};
const fail = (s: GameState, id: string, a: GameAction) => {
  const r = submitAction(s, id, a, t);
  if (r.ok) throw new Error('expected failure');
  return r.code;
};
const step = (s: GameState, to: string) => {
  for (let i = 0; i < 20 && s.phase !== to; i++) s = advance(s, (t += 1000));
  expect(s.phase).toBe(to);
  return s;
};
const kill = (s: GameState, id: string): GameState => ({ ...s, players: s.players.map((p) => (p.id === id ? { ...p, alive: false } : p)) });
/** Both mafia agree on `target`. */
const lock = (s: GameState, target: string) => {
  s = act(s, 'p1', { type: 'mafia:pick', targetId: target });
  s = act(s, 'p2', { type: 'mafia:pick', targetId: target });
  s = act(s, 'p1', { type: 'mafia:confirm' });
  return act(s, 'p2', { type: 'mafia:confirm' });
};

describe('phase machine', () => {
  it('walks intro → night → morning → day → vote → elimination → next night with endsAt set', () => {
    let s = makeGame(R7, 'normal', 0);
    expect(s.phase).toBe('intro');
    expect(s.endsAt).toBe(24_000);
    const seen: string[] = [s.phase];
    for (let i = 0; i < 9; i++) {
      s = advance(s, (t += 1000));
      seen.push(s.phase);
    }
    expect(seen).toEqual(['intro', 'nightfall', 'mafia', 'doctor', 'detective', 'morning', 'discussion', 'voting', 'elimination', 'nightfall']);
    expect(s.endsAt).toBeGreaterThan(t);
  });
  it('does not end the doctor phase early (no alive-leak)', () => {
    let s = advance(step(makeGame(R7), 'mafia'), (t += 1000));
    expect(s.phase).toBe('doctor');
    s = act(s, 'p4', { type: 'doctor:protect', targetId: 'p5' });
    expect(s.phase).toBe('doctor');
  });
});

describe('mafia timer', () => {
  it('gives the mafia 60 seconds and the doctor and detective 30', () => {
    let s = step(makeGame(R7), 'mafia');
    expect(s.endsAt! - t).toBe(60_000);
    s = advance(s, (t += 1000));
    expect(s.endsAt! - t).toBe(30_000);
    s = advance(s, (t += 1000));
    expect(s.phase).toBe('detective');
    expect(s.endsAt! - t).toBe(30_000);
  });
  it('cuts the clock to 10 seconds when every living mafia confirms, staying in the mafia phase', () => {
    let s = step(makeGame(R7), 'mafia');
    t += 5_000; // 55 s left
    s = lock(s, 'p5');
    expect(s.phase).toBe('mafia');
    expect(s.night.lockedTarget).toBe('p5');
    expect(s.endsAt).toBe(t + 10_000);
  });
  it('leaves the clock alone when 10 seconds or less remain', () => {
    let s = step(makeGame(R7), 'mafia');
    const endsAt = s.endsAt!;
    t = endsAt - 7_000;
    s = lock(s, 'p5');
    expect(s.phase).toBe('mafia');
    expect(s.endsAt).toBe(endsAt);
  });
  it('does not cut the clock before everyone agrees', () => {
    let s = step(makeGame(R7), 'mafia');
    const endsAt = s.endsAt!;
    s = act(s, 'p1', { type: 'mafia:pick', targetId: 'p5' });
    s = act(s, 'p1', { type: 'mafia:confirm' });
    expect(s.endsAt).toBe(endsAt);
  });
  it('locks picks once the family has decided, but chat stays open', () => {
    let s = lock(step(makeGame(R7), 'mafia'), 'p5');
    expect(fail(s, 'p1', { type: 'mafia:pick', targetId: 'p6' })).toBe('already-acted');
    expect(fail(s, 'p2', { type: 'mafia:confirm' })).toBe('already-acted');
    s = act(s, 'p1', { type: 'mafia:chat', text: 'Done.' });
    expect(s.night.lockedTarget).toBe('p5');
  });
});

describe('mafia', () => {
  it('rejects targeting mafia, unknown targets and non-mafia use', () => {
    const s = step(makeGame(R7), 'mafia');
    expect(fail(s, 'p1', { type: 'mafia:pick', targetId: 'p2' })).toBe('bad-target');
    expect(fail(s, 'p1', { type: 'mafia:pick', targetId: 'nobody' })).toBe('bad-target');
    expect(fail(s, 'p5', { type: 'mafia:pick', targetId: 'p6' })).toBe('forbidden');
    expect(fail(s, 'p5', { type: 'mafia:chat', text: 'hi' })).toBe('forbidden');
    expect(fail(s, 'p1', { type: 'mafia:confirm' })).toBe('bad-request');
    expect(fail(kill(s, 'p6'), 'p1', { type: 'mafia:pick', targetId: 'p6' })).toBe('bad-target');
  });
  it('locks only when all living mafia confirm the same target; changing pick unconfirms', () => {
    let s = step(makeGame(R7), 'mafia');
    s = act(s, 'p1', { type: 'mafia:pick', targetId: 'p5' });
    s = act(s, 'p1', { type: 'mafia:confirm' });
    s = act(s, 'p2', { type: 'mafia:pick', targetId: 'p6' });
    s = act(s, 'p2', { type: 'mafia:confirm' });
    expect(s.phase).toBe('mafia');
    s = act(s, 'p2', { type: 'mafia:pick', targetId: 'p5' });
    expect(s.night.confirmed).toEqual(['p1']);
    s = act(s, 'p2', { type: 'mafia:confirm' });
    expect(s.phase).toBe('mafia'); // locked: the clock is cut to 10 s, not ended
    expect(s.night.lockedTarget).toBe('p5');
  });
  it('timer expiry without unanimity → no kill', () => {
    let s = step(makeGame(R7), 'mafia');
    s = act(s, 'p1', { type: 'mafia:pick', targetId: 'p5' });
    s = act(s, 'p1', { type: 'mafia:confirm' });
    s = step(s, 'morning');
    expect(s.morning).toEqual({ kind: 'quiet' });
    expect(s.players.every((p) => p.alive)).toBe(true);
  });
  it('chat is capped in length and rate, trimmed, and phase-bound', () => {
    let s = step(makeGame(R7), 'mafia');
    expect(fail(s, 'p1', { type: 'mafia:chat', text: 'x'.repeat(201) })).toBe('bad-request');
    expect(fail(s, 'p1', { type: 'mafia:chat', text: '   ' })).toBe('bad-request');
    for (let i = 0; i < 5; i++) s = act(s, 'p1', { type: 'mafia:chat', text: `  hi ${i} ` });
    expect(s.night.chat[0]!.text).toBe('hi 0');
    expect(fail(s, 'p1', { type: 'mafia:chat', text: 'too fast' })).toBe('rate-limited');
    t += 11_000;
    expect(submitAction(s, 'p1', { type: 'mafia:chat', text: 'later' }, t).ok).toBe(true);
    expect(fail(step(s, 'doctor'), 'p1', { type: 'mafia:chat', text: 'late' })).toBe('wrong-phase');
  });
  it('dead mafia lose chat, picks and views; only living mafia must agree', () => {
    let s = step(kill(makeGame(R7), 'p2'), 'mafia');
    expect(fail(s, 'p2', { type: 'mafia:chat', text: 'hello' })).toBe('dead');
    expect(privateView(s, 'p2').mafia).toBeNull();
    s = act(s, 'p1', { type: 'mafia:pick', targetId: 'p5' });
    s = act(s, 'p1', { type: 'mafia:confirm' });
    expect(s.night.lockedTarget).toBe('p5');
  });
});

describe('doctor and resolution', () => {
  const night = (protect: string | null, target: string | null) => {
    let s = step(makeGame(R7), 'mafia');
    if (target) s = lock(s, target);
    s = step(s, 'doctor');
    if (protect) s = act(s, 'p4', { type: 'doctor:protect', targetId: protect });
    return step(s, 'morning');
  };
  it('kills an unprotected victim', () => {
    const s = night('p6', 'p5');
    expect(s.morning).toEqual({ kind: 'killed', playerId: 'p5' });
    expect(s.players.find((p) => p.id === 'p5')!.alive).toBe(false);
  });
  it('protection saves the victim; doctor may save themselves', () => {
    const s = night('p5', 'p5');
    expect(s.morning).toEqual({ kind: 'saved' });
    expect(s.players.every((p) => p.alive)).toBe(true);
    expect(night('p4', 'p4').morning).toEqual({ kind: 'saved' });
  });
  it('quiet night when nobody is targeted', () => {
    expect(night('p5', null).morning).toEqual({ kind: 'quiet' });
  });
  it('rejects non-doctor, wrong phase, unknown target', () => {
    let s = step(makeGame(R7), 'mafia');
    expect(fail(s, 'p4', { type: 'doctor:protect', targetId: 'p5' })).toBe('wrong-phase');
    s = step(s, 'doctor');
    expect(fail(s, 'p5', { type: 'doctor:protect', targetId: 'p5' })).toBe('forbidden');
    expect(fail(s, 'p4', { type: 'doctor:protect', targetId: 'zzz' })).toBe('bad-target');
    expect(fail(kill(s, 'p4'), 'p4', { type: 'doctor:protect', targetId: 'p5' })).toBe('dead');
  });
  it('the doctor never learns the mafia target', () => {
    let s = step(makeGame(R7), 'mafia');
    s = step(lock(s, 'p5'), 'doctor');
    const view = privateView(s, 'p4');
    expect(view.mafia).toBeNull();
    expect(JSON.stringify(view)).not.toContain('lockedTarget');
  });
});

describe('detective', () => {
  const invest = (difficulty: 'normal' | 'difficult', target: string, o: { kill?: string; protect?: string } = {}) => {
    let s = step(makeGame(R7, difficulty), 'mafia');
    if (o.kill) s = lock(s, o.kill);
    s = step(s, 'doctor');
    if (o.protect) s = act(s, 'p4', { type: 'doctor:protect', targetId: o.protect });
    s = step(s, 'detective');
    return act(s, 'p3', { type: 'detective:investigate', targetId: target });
  };
  const text = (s: GameState) => privateView(s, 'p3').detective!.result!.text;

  it('NORMAL: MAFIA / NOT MAFIA', () => {
    expect(text(invest('normal', 'p1'))).toBe('MAFIA');
    expect(text(invest('normal', 'p5'))).toBe('NOT MAFIA');
    expect(text(invest('normal', 'p4'))).toBe('NOT MAFIA');
  });
  it('DIFFICULT 1: tonight’s victim or protected → not alone', () => {
    const msg = 'Name5 was not alone and you did not want to disturb them.';
    expect(text(invest('difficult', 'p5', { kill: 'p5' }))).toBe(msg);
    expect(text(invest('difficult', 'p5', { protect: 'p5' }))).toBe(msg);
    expect(text(invest('difficult', 'p5', { kill: 'p5', protect: 'p5' }))).toBe(msg);
  });
  it('DIFFICULT 1 outranks 2 (doctor/mafia that is protected or targeted)', () => {
    expect(text(invest('difficult', 'p4', { protect: 'p4' }))).toContain('not alone');
    expect(text(invest('difficult', 'p1', { protect: 'p1' }))).toContain('not alone');
    expect(text(invest('difficult', 'p4', { kill: 'p4' }))).toContain('not alone');
  });
  it('DIFFICULT 2: unprotected mafia or doctor → not home', () => {
    expect(text(invest('difficult', 'p1'))).toBe('Name1 was not home when the detective searched their house.');
    expect(text(invest('difficult', 'p4', { kill: 'p5' }))).toContain('not home');
  });
  it('DIFFICULT 3: everyone else → quiet night', () => {
    expect(text(invest('difficult', 'p6', { kill: 'p5', protect: 'p7' }))).toBe('Name6 appeared to have spent a quiet night at home.');
  });
  it('casebook keeps every past result for the whole game, in the Detective view only', () => {
    let s = invest('normal', 'p1');
    s = step(s, 'nightfall');
    s = step(s, 'detective');
    s = act(s, 'p3', { type: 'detective:investigate', targetId: 'p5' });
    const book = privateView(s, 'p3').detective!.casebook;
    expect(book.map((e) => [e.night, e.targetName, e.text])).toEqual([
      [1, 'Name1', 'MAFIA'],
      [2, 'Name5', 'NOT MAFIA'],
    ]);
    expect(privateView(kill(s, 'p3'), 'p3').detective!.casebook).toHaveLength(2);
    expect(privateView(s, 'p4').detective).toBeNull();
    expect(JSON.stringify(publicView(s))).not.toContain('casebook');
    expect(JSON.stringify(publicView(s))).not.toContain('NOT MAFIA');
  });
  it('one investigation only, never self, wrong role/phase/dead rejected', () => {
    let s = step(makeGame(R7), 'mafia');
    expect(fail(s, 'p3', { type: 'detective:investigate', targetId: 'p5' })).toBe('wrong-phase');
    s = step(s, 'detective');
    expect(fail(s, 'p3', { type: 'detective:investigate', targetId: 'p3' })).toBe('bad-target');
    expect(fail(s, 'p4', { type: 'detective:investigate', targetId: 'p5' })).toBe('forbidden');
    expect(fail(kill(s, 'p3'), 'p3', { type: 'detective:investigate', targetId: 'p5' })).toBe('dead');
    expect(fail(kill(s, 'p5'), 'p3', { type: 'detective:investigate', targetId: 'p5' })).toBe('bad-target');
    s = act(s, 'p3', { type: 'detective:investigate', targetId: 'p5' });
    expect(fail(s, 'p3', { type: 'detective:investigate', targetId: 'p6' })).toBe('already-acted');
  });
});

describe('voting', () => {
  const toVote = () => step(makeGame(R7), 'voting');
  const vote = (s: GameState, v: string, target: string) => act(s, v, { type: 'vote:cast', targetId: target });
  const allVote = (s: GameState, votes: Record<string, string>) => Object.entries(votes).reduce((acc, [v, tg]) => vote(acc, v, tg), s);

  it('eliminates the plurality; public tally lists who voted for whom; ends early when all voted', () => {
    const s = allVote(toVote(), { p1: 'p5', p2: 'p5', p3: 'p5', p4: 'p6', p5: 'p6', p6: 'p5', p7: 'p6' });
    expect(s.phase).toBe('elimination');
    expect(s.eliminatedId).toBe('p5');
    const round = publicView(s).voteRounds[0]!;
    expect(round.votes).toContainEqual({ voterId: 'p1', votedFor: 'p5' });
    expect(round.tally[0]).toEqual({ playerId: 'p5', count: 4 });
  });
  it('rejects self-vote, change, dead voter/target, non-voting phase', () => {
    let s = toVote();
    expect(fail(s, 'p1', { type: 'vote:cast', targetId: 'p1' })).toBe('bad-target');
    expect(fail(s, 'p1', { type: 'vote:cast', targetId: 'nobody' })).toBe('bad-target');
    s = vote(s, 'p1', 'p5');
    expect(fail(s, 'p1', { type: 'vote:cast', targetId: 'p6' })).toBe('already-acted');
    expect(fail(step(makeGame(R7), 'discussion'), 'p1', { type: 'vote:cast', targetId: 'p5' })).toBe('wrong-phase');
    const d = step(kill(makeGame(R7), 'p5'), 'voting');
    expect(fail(d, 'p5', { type: 'vote:cast', targetId: 'p6' })).toBe('dead');
    expect(fail(d, 'p6', { type: 'vote:cast', targetId: 'p5' })).toBe('bad-target');
  });
  it('missing votes are abstentions; zero votes → no elimination', () => {
    const s = step(toVote(), 'elimination');
    expect(s.eliminatedId).toBeNull();
    expect(publicView(s).voteRounds[0]!.outcome).toEqual({ kind: 'none' });
  });
  it('ballots are hidden until the round closes', () => {
    const v = publicView(vote(toVote(), 'p1', 'p5'));
    expect(v.voting!.voted).toEqual(['p1']);
    expect(JSON.stringify(v)).not.toContain('votedFor');
  });
  it('tie → runoff among tied; tied players can only vote for other tied players', () => {
    let s = step(allVote(toVote(), { p1: 'p5', p2: 'p5', p3: 'p6', p4: 'p6' }), 'runoff');
    expect(s.voteCandidates).toEqual(['p5', 'p6']);
    expect(fail(s, 'p7', { type: 'vote:cast', targetId: 'p1' })).toBe('bad-target');
    expect(fail(s, 'p5', { type: 'vote:cast', targetId: 'p5' })).toBe('bad-target');
    expect(fail(s, 'p5', { type: 'vote:cast', targetId: 'p7' })).toBe('bad-target');
    s = allVote(s, { p5: 'p6', p6: 'p5', p1: 'p6', p2: 'p6', p3: 'p6', p4: 'p6', p7: 'p6' });
    expect(s.phase).toBe('elimination');
    expect(s.eliminatedId).toBe('p6');
    expect(publicView(s).voteRounds).toHaveLength(2);
  });
  it('runoff tie → no elimination', () => {
    let s = step(allVote(toVote(), { p1: 'p5', p2: 'p5', p3: 'p6', p4: 'p6' }), 'runoff');
    s = step(allVote(s, { p5: 'p6', p6: 'p5' }), 'elimination');
    expect(s.eliminatedId).toBeNull();
  });
});

describe('win conditions', () => {
  const mk = (roles: [RoleId, boolean][]) => roles.map(([role, alive], i) => ({ id: `q${i}`, name: `Q${i}`, role, alive, connected: true }));
  it('mafia win at parity, town win with no mafia, otherwise null', () => {
    expect(checkWin(mk([['mafia', true], ['civilian', true], ['civilian', false]]))).toBe('mafia');
    expect(checkWin(mk([['mafia', true], ['civilian', true], ['doctor', true]]))).toBeNull();
    expect(checkWin(mk([['mafia', false], ['civilian', true]]))).toBe('town');
  });
  it('town win after voting out the last mafia; summary then reveals roles', () => {
    let s = step(makeGame(R5), 'voting');
    s = ['p2', 'p3', 'p4', 'p5'].reduce((acc, v) => act(acc, v, { type: 'vote:cast', targetId: 'p1' }), s);
    s = step(s, 'gameOver');
    expect(s.winner).toBe('town');
    const v = publicView(s);
    expect(v.winner).toBe('town');
    expect(v.summary!.players.find((p) => p.id === 'p1')!.role).toBe('mafia');
    expect(s.endsAt).toBeNull();
    expect(fail(s, 'p2', { type: 'vote:cast', targetId: 'p3' })).toBe('wrong-phase');
  });
  it('mafia win after a night kill brings parity; the death is announced first', () => {
    const roles: RoleId[] = ['mafia', 'civilian', 'civilian', 'doctor', 'detective'];
    const night = (dead: string[]) => {
      let s = makeGame(roles);
      for (const d of dead) s = kill(s, d);
      s = step(s, 'mafia');
      s = act(s, 'p1', { type: 'mafia:pick', targetId: 'p3' });
      s = act(s, 'p1', { type: 'mafia:confirm' });
      return step(s, 'morning');
    };
    const notYet = night(['p2']); // 1 mafia vs 2 after the kill
    expect(publicView(notYet).winner).toBeNull();
    expect(step(notYet, 'discussion').phase).toBe('discussion');
    const over = night(['p2', 'p4']); // 1 vs 1
    expect(over.morning).toEqual({ kind: 'killed', playerId: 'p3' });
    expect(step(over, 'gameOver').winner).toBe('mafia');
  });
});

describe('views never leak', () => {
  it('public view has no roles before game over and no private data', () => {
    let s = step(makeGame(R7, 'difficult'), 'mafia');
    s = act(s, 'p1', { type: 'mafia:chat', text: 'secret plan' });
    s = lock(s, 'p5');
    const json = JSON.stringify(publicView(s));
    for (const bad of ['secret plan', '"role"', 'lockedTarget', 'picks', 'chat']) expect(json).not.toContain(bad);
  });
  it('civilians get only their own role; mafia get teammates; dead get role only', () => {
    let s = step(makeGame(R7), 'mafia');
    const civ = privateView(s, 'p5');
    expect(civ.role.id).toBe('civilian');
    expect(civ.mafia).toBeNull();
    expect(civ.teammates).toBeNull();
    expect(JSON.stringify(civ)).not.toContain('"p1"');
    expect(privateView(s, 'p1').teammates!.map((m) => m.id)).toEqual(['p2']);
    s = kill(s, 'p5');
    const dead = privateView(s, 'p5');
    expect(dead.alive).toBe(false);
    expect(dead.vote).toBeNull();
  });
  it('paused flag is typed and present', () => {
    expect(publicView(makeGame(R7)).paused).toBe(false);
  });
});
