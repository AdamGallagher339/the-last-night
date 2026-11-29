import { describe, expect, it } from 'vitest';
import type { RoleId } from '../roles/registry';
import { advance, submitAction } from './advance';
import { buildGazette } from './gazette';
import { ghostView } from './ghost';
import type { GameState } from './state';
import { makeGame } from './testkit';
import { privateView, publicView } from './views';

const R8: RoleId[] = ['mafia', 'detective', 'doctor', 'bodyguard', 'mayor', 'jester', 'civilian', 'civilian'];
const ON = { bodyguard: true, mayor: true, jester: true };
let t = 0;
const step = (s: GameState, to: string) => {
  for (let i = 0; i < 20 && s.phase !== to; i++) s = advance(s, (t += 1000));
  return s;
};
const ok = (r: ReturnType<typeof submitAction>) => {
  if (!r.ok) throw new Error(r.message);
  return r.state;
};

describe('private views of the new roles', () => {
  it('Bodyguard sees options only in the watch phase, never themself', () => {
    const night = step(makeGame(R8, 'normal', 0, ON), 'watch');
    const v = privateView(night, 'p4').bodyguard!;
    expect(v.canAct).toBe(true);
    expect(v.options).not.toContain('p4');
    expect(v.options).toHaveLength(7);
    expect(privateView(step(night, 'discussion'), 'p4').bodyguard).toMatchObject({ canAct: false, options: [] });
  });
  it('only the Bodyguard has a bodyguard view and only the Mayor a mayor view', () => {
    const s = step(makeGame(R8, 'normal', 0, ON), 'discussion');
    for (const p of s.players) {
      const v = privateView(s, p.id);
      expect(v.bodyguard !== null).toBe(p.role === 'bodyguard');
      expect(v.mayor !== null).toBe(p.role === 'mayor');
    }
    expect(privateView(s, 'p5').mayor).toEqual({ revealed: false, canReveal: true });
  });
  it('the Bodyguard choice and the Mayor secret never reach the public view before the reveal', () => {
    let s = step(makeGame(R8, 'normal', 0, ON), 'watch');
    s = ok(submitAction(s, 'p4', { type: 'bodyguard:guard', targetId: 'p7' }, t));
    const { settings: _s, revealedMayorId: _m, ...rest } = publicView(s);
    const text = JSON.stringify(rest);
    expect(text.match(/.{20}(bodyguard|mayor|jester|guard).{20}/i)?.[0]).toBeUndefined();
    expect(JSON.stringify(publicView(s).settings)).toMatch(/"bodyguard":true/); // the toggle itself is public by design
  });
  it('ghosts see who guards whom tonight', () => {
    let s = step(makeGame(R8, 'normal', 0, ON), 'watch');
    s = ok(submitAction(s, 'p4', { type: 'bodyguard:guard', targetId: 'p7' }, t));
    expect(ghostView(s).tonight!.guardingId).toBe('p7');
    expect(ghostView(s).roles.map((r) => r.roleName)).toEqual(expect.arrayContaining(['Bodyguard', 'Mayor', 'Jester']));
  });
});

describe('gazette of the new roles', () => {
  it('tells of the guard sacrifice, the Mayor reveal and the Jester win', () => {
    let s = step(makeGame(R8, 'normal', 0, ON), 'mafia');
    s = ok(submitAction(s, 'p1', { type: 'mafia:pick', targetId: 'p7' }, t));
    s = ok(submitAction(s, 'p1', { type: 'mafia:confirm' }, t));
    s = step(s, 'watch');
    s = ok(submitAction(s, 'p4', { type: 'bodyguard:guard', targetId: 'p7' }, t));
    s = step(s, 'discussion');
    s = ok(submitAction(s, 'p5', { type: 'mayor:reveal' }, t));
    s = step(s, 'voting');
    for (const v of ['p1', 'p2', 'p3']) s = ok(submitAction(s, v, { type: 'vote:cast', targetId: 'p6' }, t));
    s = step(s, 'gameOver');
    expect(s.winner).toBe('jester');
    const g = buildGazette(publicView(s).summary!, s.winner);
    const text = g.items.map((i) => i.text).join(' ');
    expect(text).toMatch(/Name4, the Bodyguard, stepped into the line of fire and fell in Name7's place/);
    expect(text).toMatch(/Name5 stood and revealed themselves as the Mayor/);
    expect(text).toMatch(/It was the Jester/);
    expect(g.headline).toBe('THE TOWN IS MADE A FOOL');
  });
});
