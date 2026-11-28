import { lanAddress } from './lan';

export interface Config {
  port: number;
  host: string;
  publicHost: string;
  /** Test-only game speed-up (`TLN_FAST`). 1 = real time. */
  fast: number;
}

const FAST_MAX = 100;

/** `TLN_FAST=1` or `true` means x10; a number above 1 is that factor (max 100); anything else is real time. */
function fastFactor(raw: string | undefined): number {
  if (raw === 'true' || raw === '1') return 10;
  const n = Number(raw);
  return Number.isFinite(n) && n > 1 ? Math.min(n, FAST_MAX) : 1;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  return {
    port: Number(env.PORT) || 3000,
    host: env.HOST || '0.0.0.0',
    publicHost: env.PUBLIC_HOST || lanAddress() || 'localhost',
    fast: fastFactor(env.TLN_FAST),
  };
}
