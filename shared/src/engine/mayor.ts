import { getRole } from '../roles/registry';
import { fail, type EngineFail } from './actions';
import { recordReveal } from './history';
import type { GamePlayer, GameState } from './state';

const REVEAL_PHASES = ['discussion', 'voting', 'runoff'];

/** The Mayor's one-time public reveal. From then on their ballot counts double (see ballotWeight). */
export function mayorReveal(s: GameState, me: GamePlayer): EngineFail | undefined {
  if (getRole(me.role).dayAction !== 'reveal') return fail('forbidden', 'Your role cannot do that.');
  if (!REVEAL_PHASES.includes(s.phase)) return fail('wrong-phase', 'You can reveal yourself only during the day.');
  if (s.mayorRevealed) return fail('already-acted', 'You have already revealed yourself.');
  s.mayorRevealed = me.id;
  recordReveal(s, me.id);
  return undefined;
}
