import { randomInt } from 'node:crypto';
import { LOBBY } from '@tln/shared';

/** Cryptographically random room code from the unambiguous alphabet. */
export function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < LOBBY.CODE_LENGTH; i++) code += LOBBY.CODE_ALPHABET[randomInt(LOBBY.CODE_ALPHABET.length)];
  return code;
}
