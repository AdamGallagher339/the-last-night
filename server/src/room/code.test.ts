import { describe, expect, it } from 'vitest';
import { LOBBY, normalizeCode } from '@tln/shared';
import { generateRoomCode } from './code';

describe('generateRoomCode', () => {
  it('makes 6-char codes from the unambiguous alphabet', () => {
    for (let i = 0; i < 200; i++) {
      const code = generateRoomCode();
      expect(code).toHaveLength(6);
      expect(normalizeCode(code)).toBe(code);
      for (const ch of code) expect(LOBBY.CODE_ALPHABET).toContain(ch);
    }
  });
  it('is not constant', () => {
    expect(new Set(Array.from({ length: 50 }, () => generateRoomCode())).size).toBeGreaterThan(40);
  });
});
