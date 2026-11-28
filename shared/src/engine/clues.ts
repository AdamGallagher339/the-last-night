import { getRole } from '../roles/registry';
import { type DetectiveResult, type GamePlayer, type GameState } from './state';

/**
 * What the Detective learns. Computed from tonight's real choices, so it must run after the Mafia kill is locked
 * and the Doctor has chosen (the Detective phase comes last).
 *
 * DIFFICULT priority (first match wins):
 *  1. target is tonight's locked Mafia victim OR the Doctor's protected player → "not alone"
 *  2. target is Mafia or Doctor → "not home"
 *  3. otherwise → quiet night
 */
export function investigate(s: GameState, target: GamePlayer): DetectiveResult {
  const base = { targetId: target.id, targetName: target.name };
  if (s.difficulty === 'normal') {
    const mafia = getRole(target.role).team === 'mafia';
    return { ...base, kind: 'verdict', text: mafia ? 'MAFIA' : 'NOT MAFIA' };
  }
  const { lockedTarget, protect } = s.night;
  if (target.id === lockedTarget || target.id === protect) {
    return { ...base, kind: 'clue', text: `${target.name} was not alone and you did not want to disturb them.` };
  }
  if (target.role === 'mafia' || target.role === 'doctor') {
    return { ...base, kind: 'clue', text: `${target.name} was not home when the detective searched their house.` };
  }
  return { ...base, kind: 'clue', text: `${target.name} appeared to have spent a quiet night at home.` };
}

