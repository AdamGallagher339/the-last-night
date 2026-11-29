import { describe, expect, it } from 'vitest';
import { clockHands } from './clockHands';

describe('clockHands (1 second left = 1 minute before twelve)', () => {
  it('both hands meet at twelve when the countdown ends', () => {
    expect(clockHands(0)).toEqual({ minute: 0, hour: 0 });
  });
  it('30 s left reads 11:30', () => {
    const h = clockHands(30_000);
    expect(h.minute).toBe(-180);
    expect(h.hour).toBe(-15);
  });
  it('moves forward as time runs down', () => {
    expect(clockHands(10_000).minute).toBeGreaterThan(clockHands(20_000).minute);
  });
  it('ignores negative and missing remaining time', () => {
    expect(clockHands(-500)).toEqual({ minute: 0, hour: 0 });
    expect(clockHands(null)).toEqual({ minute: 0, hour: 0 });
  });
});
