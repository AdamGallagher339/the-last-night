import type { Difficulty } from '@tln/shared';

/** Small payload validators. Socket payloads are untrusted: anything may arrive. */
export const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export function parseJoin(v: unknown): { code: unknown; name: unknown; portrait: unknown } | null {
  return isRecord(v) && typeof v.code === 'string' && typeof v.name === 'string' ? { code: v.code, name: v.name, portrait: v.portrait } : null;
}

export function parseToken(v: unknown): string | null {
  return isRecord(v) && typeof v.token === 'string' && v.token.length > 0 && v.token.length <= 128 ? v.token : null;
}

export function parseDifficulty(v: unknown): Difficulty | null {
  return isRecord(v) && (v.difficulty === 'normal' || v.difficulty === 'difficult') ? v.difficulty : null;
}

export function parsePlayerId(v: unknown): string | null {
  return isRecord(v) && typeof v.playerId === 'string' && v.playerId.length <= 64 ? v.playerId : null;
}

export const parsePortraitChoice = (v: unknown): unknown => (isRecord(v) ? v.portrait : undefined);
