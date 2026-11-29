import type { GamePrivateView, GamePublicView } from '@tln/shared';

export type Screen =
  | 'wait'
  | 'reveal'
  | 'sleep'
  | 'mafia'
  | 'doctor'
  | 'detective'
  | 'bodyguard'
  | 'morning'
  | 'discussion'
  | 'vote'
  | 'elimination'
  | 'dead'
  | 'gameOver';

/**
 * Which full-screen view a phone shows. Pure, so the privacy-critical rule is unit-tested:
 * every living player who is not acting gets `sleep`, whatever their role.
 */
export function pickScreen(pub: GamePublicView | null, priv: GamePrivateView | null): Screen {
  if (!pub || !priv || pub.phase === 'lobby') return 'wait';
  if (pub.phase === 'gameOver') return 'gameOver';
  if (pub.phase === 'intro') return 'reveal';
  if (!priv.alive) return 'dead';
  switch (pub.phase) {
    case 'mafia':
      return priv.mafia?.canAct ? 'mafia' : 'sleep';
    case 'doctor':
      return priv.doctor?.canAct ? 'doctor' : 'sleep';
    case 'detective':
      return priv.detective && (priv.detective.canAct || priv.detective.result) ? 'detective' : 'sleep';
    case 'watch':
      return priv.bodyguard?.canAct ? 'bodyguard' : 'sleep';
    case 'morning':
      return 'morning';
    case 'discussion':
      return 'discussion';
    case 'voting':
    case 'runoff':
      return 'vote';
    case 'elimination':
      return 'elimination';
    default:
      return 'sleep'; // nightfall, resolution
  }
}
