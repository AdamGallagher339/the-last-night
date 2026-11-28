import { describe, expect, it, vi } from 'vitest';
import { loadConfig } from '../config';
import { scaledClock } from './fastClock';
import type { Clock } from './clock';

describe('scaledClock', () => {
  it('divides timer delays by the factor and leaves now() alone', () => {
    const setTimeout = vi.fn(() => 'h');
    const base: Clock = { now: () => 42, setTimeout, clearTimeout: vi.fn() };
    const fast = scaledClock(base, 10);
    expect(fast.now()).toBe(42);
    expect(fast.setTimeout(() => {}, 30_000)).toBe('h');
    expect(setTimeout).toHaveBeenCalledWith(expect.any(Function), 3000);
  });
});

describe('TLN_FAST config', () => {
  it('is off by default', () => {
    expect(loadConfig({}).fast).toBe(1);
    expect(loadConfig({ TLN_FAST: '0' }).fast).toBe(1);
    expect(loadConfig({ TLN_FAST: 'nonsense' }).fast).toBe(1);
  });
  it('1 or "true" means x10, a number above 1 is used as the factor (capped)', () => {
    expect(loadConfig({ TLN_FAST: '1' }).fast).toBe(10);
    expect(loadConfig({ TLN_FAST: 'true' }).fast).toBe(10);
    expect(loadConfig({ TLN_FAST: '25' }).fast).toBe(25);
    expect(loadConfig({ TLN_FAST: '9999' }).fast).toBe(100);
  });
});
