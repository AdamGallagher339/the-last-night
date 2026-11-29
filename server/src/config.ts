import { lanAddress } from './lan';

export type Mode = 'local' | 'online';

export interface Config {
  /** `online` on a hosted service (TLN_MODE=online or Render's RENDER env); otherwise `local` (the laptop). */
  mode: Mode;
  /** Base URL phones use to join: the public https URL online, `http://<lan ip>:<port>` locally. */
  joinBaseUrl: string;
  /** Narrator voice (Kokoro). Off by default online: the model does not fit a free instance. */
  ttsEnabled: boolean;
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
  const mode: Mode = env.TLN_MODE === 'online' || (env.TLN_MODE !== 'local' && !!env.RENDER) ? 'online' : 'local';
  const port = Number(env.PORT) || 3000;
  const publicHost = env.PUBLIC_HOST || lanAddress() || 'localhost';
  const publicUrl = (env.PUBLIC_URL || env.RENDER_EXTERNAL_URL || '').replace(/\/+$/, '');
  const online = mode === 'online';
  return {
    mode,
    joinBaseUrl: online ? publicUrl || `http://localhost:${port}` : `http://${publicHost}:${port}`,
    ttsEnabled: env.TLN_TTS ? env.TLN_TTS !== 'off' : !online,
    port,
    host: env.HOST || '0.0.0.0',
    publicHost,
    fast: fastFactor(env.TLN_FAST),
  };
}
