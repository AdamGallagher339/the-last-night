import { describe, expect, it } from 'vitest';
import type { RoleId } from '../roles/registry';
import type { GameAction } from './actions';
import { advance, submitAction } from './advance';
import { removePlayerFromGame } from './admin';
import { MAFIA_CHAT } from './config';
import type { GameState } from './state';
import { makeGame } from './testkit';
import { privateView, publicView } from './views';

// p1,p2 mafia · p3 detective · p4 doctor · p5..p7 civilians
const R7: RoleId[] = ['mafia', 'mafia', 'detective', 'doctor', 'civilian', 'civilian', 'civilian'];
let t = 0;
const act = (s: GameState, id: string, a: GameAction) => {
  const r = submitAction(s, id, a, t);
  if (!r.ok) throw new Error(`${a.type} by ${id}: ${r.code} ${r.message}`);
  return r.state;
};
const code = (s: GameState, id: string, a: GameAction, now = t) => {
  const r = submitAction(s, id, a, now);
  return r.ok ? 'ok' : r.code;
};
const step = (s: GameState, to: string) => {
  for (let i = 0; i < 20 && s.phase !== to; i++) s = advance(s, (t += 1000));
  expect(s.phase).toBe(to);
  return s;
};
const kill = (s: GameState, ...ids: string[]): GameState => ({ ...s, players: s.players.map((p) => (ids.includes(p.id) ? { ...p, alive: false } : p)) });
const say = (text: string): GameAction => ({ type: 'ghost:chat', text });

describe('ghost view', () => {
  it('a dead player sees every role; living players and the public view never do', () => {
    const s = kill(step(makeGame(R7, 'normal', 0), 'discussion'), 'p5');
    const ghost = privateView(s, 'p5').ghost!;
    expect(ghost.roles).toHaveLength(7);
    expect(ghost.roles.find((r) => r.playerId === 'p1')).toMatchObject({ roleId: 'mafia', team: 'mafia' });
    expect(ghost.roles.find((r) => r.playerId === 'p4')).toMatchObject({ roleId: 'doctor', team: 'town' });
    for (const id of ['p1', 'p3', 'p4', 'p6']) expect(privateView(s, id).ghost).toBeNull();
    expect(JSON.stringify(publicView(s))).not.toContain('ghost');
  });

  it('watches the night as it happens, and only during night phases', () => {
    let s = step(makeGame(R7, 'normal', 0), 'mafia');
    s = kill(s, 'p5');
    s = act(s, 'p1', { type: 'mafia:chat', text: 'take Ann' });
    s = act(s, 'p1', { type: 'mafia:pick', targetId: 'p6' });
    s = act(s, 'p2', { type: 'mafia:pick', targetId: 'p6' });
    s = act(s, 'p1', { type: 'mafia:confirm' });
    let tonight = privateView(s, 'p5').ghost!.tonight!;
    expect(tonight.mafia.chat.map((m) => m.text)).toEqual(['take Ann']);
    expect(tonight.mafia.picks).toEqual([
      { playerId: 'p1', targetId: 'p6', confirmed: true },
      { playerId: 'p2', targetId: 'p6', confirmed: false },
    ]);
    s = act(s, 'p2', { type: 'mafia:confirm' });
    expect(privateView(s, 'p5').ghost!.tonight!.mafia.lockedTargetId).toBe('p6');
    s = step(s, 'doctor');
    s = act(s, 'p4', { type: 'doctor:protect', targetId: 'p6' });
    expect(privateView(s, 'p5').ghost!.tonight!.protectingId).toBe('p6');
    s = step(s, 'detective');
    s = act(s, 'p3', { type: 'detective:investigate', targetId: 'p1' });
    tonight = privateView(s, 'p5').ghost!.tonight!;
    expect(tonight.investigation).toMatchObject({ targetId: 'p1' });
    s = step(s, 'discussion');
    expect(privateView(s, 'p5').ghost!.tonight).toBeNull();
    expect(privateView(s, 'p5').ghost!.casebook).toHaveLength(1);
  });

  it('is gone at game over (everything is public then)', () => {
    const s = { ...kill(makeGame(R7), 'p5'), phase: 'gameOver' as const };
    expect(privateView(s, 'p5').ghost).toBeNull();
  });

  it('a player removed mid-game becomes a ghost', () => {
    const s0 = step(makeGame(R7, 'normal', 0), 'discussion');
    s0.players.find((p) => p.id === 'p6')!.connected = false;
    const r = removePlayerFromGame(s0, 'p6', t);
    expect(r.ok).toBe(true);
    if (r.ok) expect(privateView(r.state, 'p6').ghost!.roles).toHaveLength(7);
  });
});

describe('ghost:chat', () => {
  const dead = () => kill(step(makeGame(R7, 'normal', 0), 'discussion'), 'p5', 'p6');

  it('is rejected from the living, in every phase', () => {
    let s = makeGame(R7, 'normal', 0);
    for (const phase of ['intro', 'mafia', 'discussion', 'voting']) {
      s = step(s, phase);
      expect(code(s, 'p1', say('boo')), phase).toBe('forbidden');
      expect(code(s, 'p7', say('boo')), phase).toBe('forbidden');
    }
  });

  it('is delivered to every ghost and to nobody else, in any phase while the game runs', () => {
    let s = dead();
    for (const phase of ['discussion', 'voting', 'elimination', 'nightfall', 'mafia', 'doctor']) {
      s = step(s, phase);
      t += MAFIA_CHAT.windowMs + 1;
      s = act(s, 'p5', say(`hi from ${phase}`));
    }
    s = act(s, 'p6', say('hello'));
    const texts = privateView(s, 'p6').ghost!.chat.map((m) => m.text);
    expect(texts[0]).toBe('hi from discussion');
    expect(texts.at(-1)).toBe('hello');
    expect(privateView(s, 'p5').ghost!.chat).toEqual(privateView(s, 'p6').ghost!.chat);
    for (const id of ['p1', 'p3', 'p7']) expect(JSON.stringify(privateView(s, id))).not.toContain('hello');
    expect(JSON.stringify(publicView(s))).not.toContain('hello');
    expect(JSON.stringify(s.night.chat)).not.toContain('hello'); // never leaks into the Mafia chat
  });

  it('is capped, cleaned and rate limited like the Mafia chat', () => {
    const s = dead();
    expect(code(s, 'p5', say(''))).toBe('bad-request');
    expect(code(s, 'p5', say('   '))).toBe('bad-request');
    expect(code(s, 'p5', say('x'.repeat(MAFIA_CHAT.maxLength + 1)))).toBe('bad-request');
    expect(code(s, 'p5', { type: 'ghost:chat', text: 5 as unknown as string })).toBe('bad-request');
    let n = s;
    for (let i = 0; i < MAFIA_CHAT.maxMessages; i++) n = act(n, 'p5', say(`m${i}`));
    expect(code(n, 'p5', say('too fast'))).toBe('rate-limited');
    expect(code(n, 'p6', say('other player is fine'))).toBe('ok');
    expect(code(n, 'p5', say('later'), t + MAFIA_CHAT.windowMs + 1)).toBe('ok');
    const clean = act(s, 'p5', say('  a\u0000  b\n c '));
    expect(privateView(clean, 'p5').ghost!.chat[0]!.text).toBe('a b c');
  });

  it('keeps at most the history limit', () => {
    let s = dead();
    for (let i = 0; i < MAFIA_CHAT.history + 5; i++) {
      t += MAFIA_CHAT.windowMs + 1;
      s = act(s, 'p5', say(`m${i}`));
    }
    const chat = privateView(s, 'p5').ghost!.chat;
    expect(chat).toHaveLength(MAFIA_CHAT.history);
    expect(chat.at(-1)!.text).toBe(`m${MAFIA_CHAT.history + 4}`);
  });

  it('is refused while paused and after the game is over', () => {
    const s = dead();
    expect(code({ ...s, paused: true, pausedAt: t }, 'p5', say('x'))).toBe('paused');
    expect(code({ ...s, phase: 'gameOver', endsAt: null }, 'p5', say('x'))).toBe('wrong-phase');
  });

  it('dead players still cannot do anything else', () => {
    const s = step(dead(), 'voting');
    expect(code(s, 'p5', { type: 'vote:cast', targetId: 'p1' })).toBe('dead');
  });
});
