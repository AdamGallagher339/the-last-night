import { getRole } from '../roles/registry';
import { MAFIA_CHAT, MAFIA_LOCK_GRACE_SECONDS } from './config';
import { fail, type EngineFail, type GameAction } from './actions';
import { investigate } from './clues';
import { recordNight } from './history';
import { findPlayer, isMafia, livingPlayers, type GamePlayer, type GameState } from './state';

type Err = EngineFail | undefined;
type Action<T extends GameAction['type']> = Extract<GameAction, { type: T }>;

type Kind = 'kill' | 'protect' | 'investigate' | 'guard';
const hasAbility = (p: GamePlayer, kind: Kind) => getRole(p.role).nightAction === kind;

/** Role and phase guards shared by all night actions. */
function guard(s: GameState, me: GamePlayer, kind: Kind, phase: 'mafia' | 'doctor' | 'detective' | 'watch'): Err {
  if (!hasAbility(me, kind)) return fail('forbidden', 'Your role cannot do that.');
  if (s.phase !== phase) return fail('wrong-phase', 'That action is not available right now.');
  return undefined;
}

export const livingMafia = (s: GameState): GamePlayer[] => livingPlayers(s).filter(isMafia);

/** Mafia may not target Mafia (decision #28): a living non-Mafia player. */
export const mafiaOptions = (s: GameState): string[] => livingPlayers(s).filter((p) => !isMafia(p)).map((p) => p.id);

export function mafiaChat(s: GameState, me: GamePlayer, a: Action<'mafia:chat'>, now: number): Err {
  const bad = guard(s, me, 'kill', 'mafia');
  if (bad) return bad;
  const text = typeof a.text === 'string' ? a.text.replace(/[\p{Cc}\p{Cf}]/gu, ' ').replace(/\s+/g, ' ').trim() : '';
  if (!text || [...text].length > MAFIA_CHAT.maxLength) {
    return fail('bad-request', `Messages must be 1–${MAFIA_CHAT.maxLength} characters.`);
  }
  const recent = (s.night.chatTimes[me.id] ?? []).filter((t) => now - t < MAFIA_CHAT.windowMs);
  if (recent.length >= MAFIA_CHAT.maxMessages) return fail('rate-limited', 'Slow down: too many messages.');
  s.night.chatTimes[me.id] = [...recent, now];
  s.night.chat.push({ seq: ++s.night.chatSeq, playerId: me.id, name: me.name, text, at: now });
  if (s.night.chat.length > MAFIA_CHAT.history) s.night.chat.shift();
  return undefined;
}

export function mafiaPick(s: GameState, me: GamePlayer, a: Action<'mafia:pick'>): Err {
  const bad = guard(s, me, 'kill', 'mafia');
  if (bad) return bad;
  if (typeof a.targetId !== 'string' || !mafiaOptions(s).includes(a.targetId)) {
    return fail('bad-target', 'Choose a living player who is not Mafia.');
  }
  if (s.night.lockedTarget) return fail('already-acted', 'The family has decided.');
  s.night.picks[me.id] = a.targetId;
  // Changing your mind withdraws only your own confirmation.
  s.night.confirmed = s.night.confirmed.filter((id) => id !== me.id);
  return undefined;
}

export function mafiaConfirm(s: GameState, me: GamePlayer, now: number): Err {
  const bad = guard(s, me, 'kill', 'mafia');
  if (bad) return bad;
  if (s.night.lockedTarget) return fail('already-acted', 'The family has decided.');
  if (!s.night.picks[me.id]) return fail('bad-request', 'Pick a victim first.');
  if (!s.night.confirmed.includes(me.id)) s.night.confirmed.push(me.id);
  updateLock(s, now);
  return undefined;
}

/**
 * Lock only on unanimity among LIVING mafia; anything else leaves the kill open until the timer ends. When the
 * kill locks, the phase clock is cut to `MAFIA_LOCK_GRACE_SECONDS` if more time than that was left.
 */
export function updateLock(s: GameState, now: number): void {
  if (s.night.lockedTarget) return;
  const living = livingMafia(s);
  if (!living.length) return;
  const first = s.night.picks[living[0]!.id];
  if (!first || !living.every((m) => s.night.confirmed.includes(m.id) && s.night.picks[m.id] === first)) return;
  s.night.lockedTarget = first;
  const graceEnd = now + MAFIA_LOCK_GRACE_SECONDS * 1000;
  if (s.endsAt !== null && s.endsAt > graceEnd) s.endsAt = graceEnd;
}

export function doctorProtect(s: GameState, me: GamePlayer, a: Action<'doctor:protect'>): Err {
  const bad = guard(s, me, 'protect', 'doctor');
  if (bad) return bad;
  const target = typeof a.targetId === 'string' ? findPlayer(s, a.targetId) : undefined;
  if (!target?.alive) return fail('bad-target', 'Choose a living player.');
  s.night.protect = target.id; // self allowed; may be changed until the phase ends
  return undefined;
}

export function bodyguardGuard(s: GameState, me: GamePlayer, a: Action<'bodyguard:guard'>): Err {
  const bad = guard(s, me, 'guard', 'watch');
  if (bad) return bad;
  const target = typeof a.targetId === 'string' ? findPlayer(s, a.targetId) : undefined;
  if (!target?.alive || target.id === me.id) return fail('bad-target', 'Choose a living player other than yourself.');
  s.night.guard = target.id; // may be changed until the phase ends
  return undefined;
}

export function detectiveInvestigate(s: GameState, me: GamePlayer, a: Action<'detective:investigate'>): Err {
  const bad = guard(s, me, 'investigate', 'detective');
  if (bad) return bad;
  if (s.night.investigation) return fail('already-acted', 'You have already investigated tonight.');
  const target = typeof a.targetId === 'string' ? findPlayer(s, a.targetId) : undefined;
  if (!target?.alive || target.id === me.id) return fail('bad-target', 'Choose a living player other than yourself.');
  s.night.investigation = investigate(s, target);
  s.casebook.push({ night: s.nightNumber, ...s.night.investigation });
  return undefined;
}

/**
 * Mafia target, then the Doctor, then the Bodyguard. (1) The Doctor protects the victim: saved, and the Bodyguard
 * does not die either. (2) Else the Bodyguard guards the victim: the Bodyguard dies in their place, unless the
 * Doctor protected the Bodyguard, in which case nobody dies. (3) Else the victim dies. Mutates s (a clone).
 */
export function resolveNight(s: GameState): void {
  const victim = s.night.lockedTarget;
  const bodyguard = livingPlayers(s).find((p) => getRole(p.role).nightAction === 'guard');
  let dying: string | null = victim;
  if (victim && s.night.protect !== victim && bodyguard && s.night.guard === victim && bodyguard.id !== victim) dying = bodyguard.id;
  if (!victim) {
    s.morning = { kind: 'quiet' };
  } else if (s.night.protect === dying) {
    s.morning = { kind: 'saved' };
  } else {
    const p = findPlayer(s, dying!);
    if (p) p.alive = false;
    s.morning = { kind: 'killed', playerId: dying! };
  }
  recordNight(s);
}
