import { describe, expect, it } from 'vitest';
import { createRateLimiter } from './rateLimit';

describe('rate limiter', () => {
  it('allows max hits per window per key, then refuses with a retry time', () => {
    let now = 0;
    const l = createRateLimiter({ max: 3, windowMs: 1000, now: () => now });
    for (let i = 0; i < 3; i++) expect(l.take('a').ok).toBe(true);
    const refused = l.take('a');
    expect(refused).toEqual({ ok: false, retryAfterMs: 1000 });
    expect(l.take('b').ok).toBe(true);
  });
  it('frees slots as the window slides', () => {
    let now = 0;
    const l = createRateLimiter({ max: 2, windowMs: 1000, now: () => now });
    l.take('a');
    now = 600;
    l.take('a');
    expect(l.take('a').ok).toBe(false);
    now = 1001;
    expect(l.take('a').ok).toBe(true);
  });
});
