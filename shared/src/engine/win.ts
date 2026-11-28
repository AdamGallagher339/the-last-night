import type { Team } from '../roles/types';
import { isMafia, type GamePlayer } from './state';

/** Mafia win when living Mafia ≥ living non-Mafia; Town wins when no Mafia live. Otherwise the game goes on. */
export function checkWin(players: readonly GamePlayer[]): Team | null {
  let mafia = 0;
  let others = 0;
  for (const p of players) {
    if (!p.alive) continue;
    if (isMafia(p)) mafia++;
    else others++;
  }
  if (mafia === 0) return 'town';
  if (mafia >= others) return 'mafia';
  return null;
}
