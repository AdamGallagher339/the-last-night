import { randomBytes, timingSafeEqual } from 'node:crypto';

/** Random per-start key that authorises host sockets. `HOST_KEY` overrides it (useful for tests/dev). */
export function createHostKey(env: NodeJS.ProcessEnv = process.env): string {
  return env.HOST_KEY || randomBytes(32).toString('hex');
}

/** True only for the machine itself. No proxy headers are consulted: they are client-controlled. */
export function isLoopback(address: string | undefined): boolean {
  return address === '127.0.0.1' || address === '::1' || address === '::ffff:127.0.0.1';
}

/** Timing-safe string comparison; false for non-strings and different lengths. */
export function keysMatch(given: unknown, expected: string): boolean {
  if (typeof given !== 'string') return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
