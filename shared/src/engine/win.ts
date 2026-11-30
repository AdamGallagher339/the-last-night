import type { Winner } from '../roles/types';
import { isMafia, isNeutral, type GamePlayer } from './state';

/**
 * Mafia win when living Mafia >= living non-Mafia; Town wins when no Mafia live. A living neutral (the Jester)
 * counts for neither side. The Jester's own win (voted out by day) is decided where the vote is resolved.
 */
export function checkWin(players: readonly Pick<GamePlayer, 'role' | 'alive'>[]): Winner | null {
  let mafia = 0;
  let others = 0;
  for (const p of players) {
    if (!p.alive || isNeutral(p)) continue;
    if (isMafia(p)) mafia++;
    else others++;
  }
  if (mafia === 0) return 'town';
  if (mafia >= others) return 'mafia';
  return null;
}
