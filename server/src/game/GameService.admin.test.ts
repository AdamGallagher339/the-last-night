import { describe, expect, it, vi } from 'vitest';
import type { GamePrivateView, GamePublicView } from '@tln/shared';
import { FakeClock } from '../testing/fakeClock';
import { GameService, type GameSink } from './GameService';

function setup(n = 6, sinkOverrides: Partial<GameSink> = {}) {
  const clock = new FakeClock();
  const publics: GamePublicView[] = [];
  const privates: GamePrivateView[] = [];
  const notices: string[] = [];
  const logger = vi.fn();
  const players = Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `N${i}` }));
  const svc = new GameService({
    players,
    difficulty: 'normal',
    clock,
    rng: () => 0.5,
    logger,
    sink: {
      publishPublic: (v) => void publics.push(v),
      publishPrivate: (_id, v) => void privates.push(v),
      publishNotice: (t) => void notices.push(t),
      ...sinkOverrides,
    },
  }).start();
  return { clock, svc, publics, privates, notices, players, logger };
}

describe('GameService pause / resume', () => {
  it('freezes the timer, publishes the pause, and resumes with the time that was left', () => {
    const { clock, svc, publics } = setup();
    clock.advance(4_000); // 12 s left of the intro
    expect(svc.pause()).toEqual({ ok: true });
    expect(publics.at(-1)).toMatchObject({ paused: true, pausedAt: clock.now() });
    expect(clock.pending()).toBe(0);
    clock.advance(120_000);
    expect(svc.phase).toBe('intro');
    expect(svc.resume()).toEqual({ ok: true });
    expect(publics.at(-1)).toMatchObject({ paused: false, pausedAt: null });
    expect(publics.at(-1)!.endsAt).toBe(clock.now() + 12_000);
    clock.advance(11_999);
    expect(svc.phase).toBe('intro');
    clock.advance(1);
    expect(svc.phase).toBe('nightfall');
  });
  it('rejects a double pause and a resume while running, publishing nothing', () => {
    const { svc, publics } = setup();
    expect(svc.resume()).toMatchObject({ ok: false });
    svc.pause();
    const n = publics.length;
    expect(svc.pause()).toMatchObject({ ok: false });
    expect(publics).toHaveLength(n);
  });
  it('rejects player actions while paused', () => {
    const { clock, svc, players } = setup();
    clock.advance(22_000); // mafia
    svc.pause();
    const mafia = players.find((p) => svc.privateView(p.id)!.role.id === 'mafia')!;
    expect(svc.act(mafia.id, { type: 'mafia:pick', targetId: 'p1' })).toMatchObject({ ok: false, code: 'paused' });
  });
  it('restartPhase while paused keeps it paused and the timer off', () => {
    const { clock, svc, publics } = setup();
    svc.pause();
    clock.advance(1_000);
    expect(svc.restartPhase()).toEqual({ ok: true });
    expect(publics.at(-1)).toMatchObject({ paused: true });
    expect(clock.pending()).toBe(0);
  });
});

describe('GameService admin transitions', () => {
  it('restartPhase gives the phase a fresh timer', () => {
    const { clock, svc, publics } = setup();
    clock.advance(10_000);
    svc.restartPhase();
    expect(publics.at(-1)!.endsAt).toBe(clock.now() + 16_000);
    clock.advance(15_999);
    expect(svc.phase).toBe('intro');
    clock.advance(1);
    expect(svc.phase).toBe('nightfall');
  });
  it('skip, advance and cancel move the phase and reschedule', () => {
    const { clock, svc } = setup();
    expect(svc.skipCinematic()).toEqual({ ok: true });
    expect(svc.phase).toBe('nightfall');
    expect(svc.cancelAction()).toMatchObject({ ok: false });
    expect(svc.advancePhase()).toEqual({ ok: true });
    expect(svc.phase).toBe('mafia');
    expect(svc.skipCinematic()).toMatchObject({ ok: false });
    expect(svc.cancelAction()).toEqual({ ok: true });
    expect(svc.phase).toBe('doctor');
    clock.advance(30_000);
    expect(svc.phase).toBe('detective');
  });
  it('endGame stops the timer and publishes a winner-less game over', () => {
    const { clock, svc, publics } = setup();
    expect(svc.endGame()).toEqual({ ok: true });
    expect(svc.isOver).toBe(true);
    expect(clock.pending()).toBe(0);
    expect(publics.at(-1)).toMatchObject({ phase: 'gameOver', winner: null });
    expect(publics.at(-1)!.summary).not.toBeNull();
    expect(svc.endGame()).toMatchObject({ ok: false });
    expect(svc.pause()).toMatchObject({ ok: false });
  });
  it('removePlayer kills silently, announces only the departure, and ignores connected players', () => {
    const { svc, notices, publics } = setup();
    expect(svc.removePlayer('p3')).toMatchObject({ ok: false, code: 'forbidden' });
    svc.setConnected('p3', false);
    expect(svc.removePlayer('p3')).toEqual({ ok: true });
    expect(notices).toEqual(['N3 has left Blackwood.']);
    expect(publics.at(-1)!.players.find((p) => p.id === 'p3')).toMatchObject({ alive: false });
    expect(publics.at(-1)!.morning).toBeNull();
    expect(JSON.stringify(notices)).not.toMatch(/mafia|doctor|detective|civilian/i);
  });
  it('admin calls after dispose do nothing', () => {
    const { svc, publics } = setup();
    svc.dispose();
    const n = publics.length;
    expect(svc.pause()).toMatchObject({ ok: false });
    expect(svc.skipCinematic()).toMatchObject({ ok: false });
    expect(publics).toHaveLength(n);
  });
});

describe('GameService reliability', () => {
  it('keeps the game running when publishing throws', () => {
    let boom = true;
    const { clock, svc, logger } = setup(6, {
      publishPublic: () => {
        if (boom) throw new Error('socket exploded');
      },
      publishPrivate: () => {
        if (boom) throw new Error('socket exploded');
      },
    });
    clock.advance(16_000);
    expect(svc.phase).toBe('nightfall');
    clock.advance(6_000);
    expect(svc.phase).toBe('mafia');
    expect(logger).toHaveBeenCalled();
    boom = false;
    clock.advance(30_000);
    expect(svc.phase).toBe('doctor');
  });
  it('an admin call survives a throwing publish too', () => {
    const { svc, clock } = setup(6, {
      publishPublic: () => {
        throw new Error('nope');
      },
    });
    expect(svc.pause()).toEqual({ ok: true });
    expect(svc.resume()).toEqual({ ok: true });
    clock.advance(16_000);
    expect(svc.phase).toBe('nightfall');
  });
  it('a throwing phase handler is retried, then the game ends instead of hanging', () => {
    const { svc, clock, logger } = setup();
    (svc as unknown as { state: { bad: unknown } }).state.bad = () => 1; // not cloneable: the engine will throw
    clock.advance(16_000);
    for (let i = 0; i < 6; i++) clock.advance(1_000);
    expect((svc as unknown as { state: { phase: string } }).state.phase).toBe('gameOver');
    expect(logger.mock.calls.length).toBeGreaterThanOrEqual(3);
    expect(clock.pending()).toBe(0);
  });
});
