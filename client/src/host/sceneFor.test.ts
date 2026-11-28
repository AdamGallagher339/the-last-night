import { describe, expect, it } from 'vitest';
import type { GamePublicView, Phase } from '@tln/shared';
import { sceneFor } from './sceneFor';
import { fixture, NOW } from './testing/fixtures';

const at = (phase: Phase, elapsed = 0, extra: Partial<GamePublicView> = {}) => sceneFor(fixture(phase, elapsed, extra), NOW);

describe('sceneFor', () => {
  it('maps every simple phase to its scene', () => {
    expect(at('nightfall').id).toBe('nightfall');
    expect(at('mafia').id).toBe('mafia');
    expect(at('doctor').id).toBe('doctor');
    expect(at('detective').id).toBe('detective');
    expect(at('resolution').id).toBe('sleeping');
    expect(at('discussion').id).toBe('discussion');
    expect(at('voting').id).toBe('voting');
  });

  it('spreads the four intro lines across the intro duration', () => {
    expect(at('intro', 0)).toEqual({ id: 'intro', step: 0 });
    expect(at('intro', 5_000).step).toBe(1);
    expect(at('intro', 9_000).step).toBe(2);
    expect(at('intro', 15_900).step).toBe(3);
    expect(at('intro', 99_000).step).toBe(3);
  });

  it('nightfall: falling asleep, then close your eyes', () => {
    expect(at('nightfall', 500).step).toBe(0);
    expect(at('nightfall', 4_000).step).toBe(1);
  });

  it('morning kill: sunrise, then death cinematic, then headline', () => {
    const morning = { morning: { kind: 'killed', playerId: 'clara' } } as const;
    expect(at('morning', 100, morning)).toEqual({ id: 'sunrise', step: 0 });
    expect(at('morning', 3_000, morning)).toEqual({ id: 'murder', step: 0 });
    expect(at('morning', 6_500, morning)).toEqual({ id: 'murder', step: 1 });
  });

  it('morning saved/quiet: sunrise then the text variant, no cinematic', () => {
    expect(at('morning', 100, { morning: { kind: 'saved' } }).id).toBe('sunrise');
    expect(at('morning', 4_000, { morning: { kind: 'saved' } })).toEqual({ id: 'murder', step: 1 });
    expect(at('morning', 4_000, { morning: { kind: 'quiet' } })).toEqual({ id: 'murder', step: 1 });
  });

  it('elimination: vote results first, then the name', () => {
    expect(at('elimination', 1_000)).toEqual({ id: 'voting', step: 0 });
    expect(at('elimination', 6_000)).toEqual({ id: 'elimination', step: 0 });
  });

  it('runoff: tied results at the start, then live voting', () => {
    expect(at('runoff', 1_000)).toEqual({ id: 'voting', step: 0 });
    expect(at('runoff', 20_000)).toEqual({ id: 'voting', step: 1 });
    expect(at('voting', 1_000).step).toBe(1);
  });

  it('game over: winner decides the ending', () => {
    expect(at('gameOver', 0, { winner: 'town' }).id).toBe('townVictory');
    expect(at('gameOver', 0, { winner: 'mafia' }).id).toBe('mafiaVictory');
  });

  it('falls back to the sleeping town for lobby', () => {
    expect(at('lobby').id).toBe('sleeping');
  });
});
