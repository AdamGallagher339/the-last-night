export interface RateLimiterOptions {
  max: number;
  windowMs: number;
  now?: () => number;
}

export type RateResult = { ok: true } | { ok: false; retryAfterMs: number };

/** In-memory sliding window per key (client IP). Old entries are dropped as they are looked at. */
export function createRateLimiter({ max, windowMs, now = Date.now }: RateLimiterOptions) {
  const hits = new Map<string, number[]>();
  return {
    take(key: string): RateResult {
      const t = now();
      const recent = (hits.get(key) ?? []).filter((at) => t - at < windowMs);
      if (recent.length >= max) {
        hits.set(key, recent);
        return { ok: false, retryAfterMs: recent[0]! + windowMs - t };
      }
      recent.push(t);
      hits.set(key, recent);
      if (hits.size > 5000) for (const [k, v] of hits) if (v.every((at) => t - at >= windowMs)) hits.delete(k);
      return { ok: true };
    },
  };
}
