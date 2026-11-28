import { describe, expect, it } from 'vitest';
import { ATTACKER, VICTIM_X } from './DeathCinematic';

const HALF_WIDTH = 9; // the silhouette's shoulders
const VIEW_W = 160;

describe('death cinematic staging', () => {
  it('keeps the attacker fully inside the frame whenever he is visible', () => {
    ATTACKER.x.forEach((x, i) => {
      if (ATTACKER.opacity[i]! > 0) {
        expect(x - HALF_WIDTH).toBeGreaterThanOrEqual(0);
        expect(x + HALF_WIDTH).toBeLessThanOrEqual(VIEW_W);
      }
    });
  });

  it('is visible early (fades in at once) and ends beside the victim', () => {
    expect(ATTACKER.opacity[1]).toBe(1);
    expect(ATTACKER.times[1]!).toBeLessThanOrEqual(0.25);
    const lastVisible = ATTACKER.x[ATTACKER.opacity.lastIndexOf(1)]!;
    expect(VICTIM_X - lastVisible).toBeLessThanOrEqual(2 * HALF_WIDTH);
  });

  it('keyframes line up', () => {
    expect(ATTACKER.x).toHaveLength(ATTACKER.times.length);
    expect(ATTACKER.opacity).toHaveLength(ATTACKER.times.length);
  });
});
