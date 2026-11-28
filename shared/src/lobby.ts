/** Lobby rules shared by server (authoritative) and client (pre-validation only). */

export const LOBBY = {
  MIN_PLAYERS: 5,
  MAX_PLAYERS: 20,
  NAME_MAX: 16,
  CODE_LENGTH: 6,
  /** No 0/O/1/I/L: unambiguous when read off a TV. */
  CODE_ALPHABET: 'ABCDEFGHJKMNPQRSTUVWXYZ23456789',
} as const;

export type NameResult = { ok: true; name: string } | { ok: false; message: string };

/** Trim, strip control + invisible format chars, collapse spaces, enforce 1–NAME_MAX characters. */
export function normalizeName(raw: unknown): NameResult {
  if (typeof raw !== 'string') return { ok: false, message: 'Please enter a name.' };
  const name = raw
    .replace(/[\p{Cc}\p{Cf}]/gu, '')
    .replace(/\s+/gu, ' ')
    .trim();
  const length = [...name].length;
  if (length === 0) return { ok: false, message: 'Please enter a name.' };
  if (length > LOBBY.NAME_MAX) return { ok: false, message: `Names are at most ${LOBBY.NAME_MAX} characters.` };
  return { ok: true, name };
}

/** Key for case-insensitive uniqueness. */
export const nameKey = (name: string): string => name.normalize('NFKC').toLowerCase();

/** Returns the canonical (upper-case) room code, or null if malformed. */
export function normalizeCode(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const code = raw.trim().toUpperCase();
  if (code.length !== LOBBY.CODE_LENGTH) return null;
  for (const ch of code) if (!LOBBY.CODE_ALPHABET.includes(ch)) return null;
  return code;
}
