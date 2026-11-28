import type { Clock } from './clock';

/**
 * Test-only: runs game timers `factor` times faster (delays are divided; `now()` stays real, so `endsAt` values
 * still advertise the normal durations). Enabled by `TLN_FAST` and off by default; never used in a real game.
 */
export function scaledClock(base: Clock, factor: number): Clock {
  return {
    now: () => base.now(),
    setTimeout: (fn, ms) => base.setTimeout(fn, ms / factor),
    clearTimeout: (h) => base.clearTimeout(h),
  };
}
