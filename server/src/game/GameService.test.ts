import { describe, expect, it } from 'vitest';
import type { GamePrivateView, GamePublicView } from '@tln/shared';
import { FakeClock } from '../testing/fakeClock';
import { GameService } from './GameService';

function setup(n = 6) {
  const clock = new FakeClock();
  const publics: GamePublicView[] = [];
  const privates: { id: string; view: GamePrivateView }[] = [];
  const players = Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `N${i}` }));
  const svc = new GameService({
    players,
    difficulty: 'normal',
    clock,
    rng: () => 0.5,
    sink: { publishPublic: (v) => publics.push(v), publishPrivate: (id, view) => privates.push({ id, view }) },
  }).start();
  const roleOf = (role: string) => players.find((p) => svc.privateView(p.id)!.role.id === role)!.id;
  return { clock, svc, publics, privates, players, roleOf };
}

describe('GameService', () => {
  it('publishes the public view and one private view per player on start', () => {
    const { publics, privates, svc } = setup();
    expect(publics).toHaveLength(1);
    expect(publics[0]!.phase).toBe('intro');
    expect(privates).toHaveLength(6);
    expect(svc.publicView().endsAt).toBeGreaterThan(0);
  });
  it('advances phases on the fake clock and sets endsAt each time', () => {
    const { clock, svc } = setup();
    const seen = [svc.phase];
    for (const secs of [24, 6, 60, 30, 30]) {
      clock.advance(secs * 1000);
      seen.push(svc.phase);
    }
    expect(seen).toEqual(['intro', 'nightfall', 'mafia', 'doctor', 'detective', 'morning']);
    expect(svc.publicView().endsAt).toBe(clock.now() + 15_000);
  });
  it('cuts the mafia clock to 10 s once the kill locks, and reschedules the timer', () => {
    const { clock, svc, roleOf, players } = setup();
    clock.advance(30_000);
    clock.advance(5_000); // 55 s of the mafia phase left
    const mafia = roleOf('mafia');
    const victim = players.find((p) => p.id !== mafia && p.id !== roleOf('doctor') && p.id !== roleOf('detective'))!.id;
    expect(svc.act(mafia, { type: 'mafia:pick', targetId: victim }).ok).toBe(true);
    expect(svc.act(mafia, { type: 'mafia:confirm' }).ok).toBe(true);
    expect(svc.phase).toBe('mafia');
    expect(svc.publicView().endsAt).toBe(clock.now() + 10_000);
    clock.advance(9_999);
    expect(svc.phase).toBe('mafia');
    clock.advance(1);
    expect(svc.phase).toBe('doctor');
    clock.advance(30_000);
    expect(svc.phase).toBe('detective');
  });
  it('rejects invalid actions without publishing anything', () => {
    const { svc, publics, privates, roleOf } = setup();
    const before = [publics.length, privates.length];
    const r = svc.act(roleOf('mafia'), { type: 'mafia:pick', targetId: 'p1' }); // wrong phase (intro)
    expect(r).toMatchObject({ ok: false, code: 'wrong-phase' });
    expect(svc.act('ghost', { type: 'mafia:confirm' })).toMatchObject({ ok: false, code: 'no-such-player' });
    expect([publics.length, privates.length]).toEqual(before);
  });
  it('setConnected updates only the public player list', () => {
    const { svc, publics } = setup();
    svc.setConnected('p2', false);
    expect(publics.at(-1)!.players.find((p) => p.id === 'p2')!.connected).toBe(false);
  });
  it('dispose stops timers and further actions', () => {
    const { svc, clock, publics } = setup();
    svc.dispose();
    const count = publics.length;
    clock.advance(60_000);
    expect(publics).toHaveLength(count);
    expect(clock.pending()).toBe(0);
    expect(svc.act('p0', { type: 'mafia:confirm' }).ok).toBe(false);
  });
});
