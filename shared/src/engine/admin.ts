import { phaseSeconds } from '../settings';
import type { PHASE_SECONDS } from './config';
import { fail, type EngineFail } from './actions';
import { advance, isComplete } from './advance';
import { recordEnded, recordRemoved } from './history';
import { updateLock } from './night';
import { clone, enterPhase, findPlayer, type GameState, type Phase } from './state';
import { checkWin } from './win';

/**
 * Host administration, as pure functions like the rest of the engine: each returns a new state or a typed failure.
 * Nothing here reads a role: results are the same public facts the TV already shows, so none of it can leak
 * (a cancelled night phase looks identical whichever role it belonged to, and whether that role lives).
 */
export type AdminResult<T extends object = object> = ({ ok: true; state: GameState } & T) | EngineFail;

const RUNNING: readonly Phase[] = ['intro', 'nightfall', 'mafia', 'doctor', 'detective', 'watch', 'morning', 'discussion', 'voting', 'runoff', 'elimination'];
/** Non-interactive phases: nobody has anything to do, so the host may jump past them. */
const CINEMATIC: readonly Phase[] = ['intro', 'nightfall', 'morning', 'elimination'];
const NIGHT_ACTION: readonly Phase[] = ['mafia', 'doctor', 'detective', 'watch'];

const notRunning = () => fail('wrong-phase', 'There is no game in progress.');
const isRunning = (s: GameState) => RUNNING.includes(s.phase);

/** A paused game stays frozen after an admin transition: the new phase starts at `now` and waits for resume. */
function keepFrozen(s: GameState, now: number): GameState {
  if (s.paused) s.pausedAt = now;
  return s;
}

export function pauseGame(state: GameState, now: number): AdminResult {
  if (!isRunning(state)) return notRunning();
  if (state.paused) return fail('wrong-phase', 'The story is already paused.');
  const s = clone(state);
  s.paused = true;
  s.pausedAt = now;
  return { ok: true, state: s };
}

export function resumeGame(state: GameState, now: number): AdminResult {
  if (!state.paused || state.pausedAt === null) return fail('wrong-phase', 'The story is not paused.');
  const s = clone(state);
  if (s.endsAt !== null) s.endsAt += Math.max(0, now - state.pausedAt);
  s.paused = false;
  s.pausedAt = null;
  return { ok: true, state: s };
}

/** Wipes what players did in the current phase and gives it a fresh timer. */
export function restartPhase(state: GameState, now: number): AdminResult {
  if (!isRunning(state)) return notRunning();
  const s = clone(state);
  switch (s.phase) {
    case 'mafia':
      Object.assign(s.night, { picks: {}, confirmed: [], chat: [], chatTimes: {}, chatSeq: 0, lockedTarget: null });
      break;
    case 'doctor':
      s.night.protect = null;
      break;
    case 'detective':
      s.night.investigation = null;
      break;
    case 'watch':
      s.night.guard = null;
      break;
    case 'voting':
    case 'runoff':
      s.ballots = {};
      break;
  }
  s.endsAt = now + phaseSeconds(s.settings, s.phase as keyof typeof PHASE_SECONDS) * 1000;
  return { ok: true, state: keepFrozen(s, now) };
}

export function skipCinematic(state: GameState, now: number): AdminResult {
  if (!CINEMATIC.includes(state.phase)) return fail('wrong-phase', 'Only the story scenes can be skipped.');
  return { ok: true, state: keepFrozen(advance(state, now), now) };
}

export function forceAdvance(state: GameState, now: number): AdminResult {
  if (!isRunning(state)) return notRunning();
  return { ok: true, state: keepFrozen(advance(state, now), now) };
}

/** Ends a night action phase as if its timer ran out. The message is the same for all three night phases. */
export function cancelAction(state: GameState, now: number): AdminResult {
  if (!NIGHT_ACTION.includes(state.phase)) return fail('wrong-phase', 'There is no waiting action to cancel.');
  return { ok: true, state: keepFrozen(advance(state, now), now) };
}

/** Ends at once with no winner; the summary becomes visible because the game is over. */
export function endGame(state: GameState, now: number): AdminResult {
  if (!isRunning(state)) return notRunning();
  const s = clone(state);
  s.winner = null;
  recordEnded(s);
  s.paused = false;
  s.pausedAt = null;
  enterPhase(s, 'gameOver', now);
  return { ok: true, state: s };
}

/**
 * Removes a disconnected player mid-game (decision #9): a living one dies silently — no role reveal, no morning
 * or elimination record — then the win condition is checked. Their half-finished actions are withdrawn.
 */
export function removePlayerFromGame(state: GameState, playerId: string, now: number): AdminResult<{ name: string; died: boolean }> {
  if (!isRunning(state)) return notRunning();
  const target = findPlayer(state, playerId);
  if (!target) return fail('no-such-player', 'That player is not in the game.');
  if (target.connected) return fail('forbidden', 'Only a disconnected player can be removed.');
  const s = clone(state);
  const me = findPlayer(s, playerId)!;
  const died = me.alive;
  me.alive = false;
  if (!died) return { ok: true, state: s, name: me.name, died };
  recordRemoved(s, playerId, me.name);

  const { night } = s;
  delete night.picks[playerId];
  for (const [mafiaId, picked] of Object.entries(night.picks)) {
    if (picked === playerId) {
      delete night.picks[mafiaId];
      night.confirmed = night.confirmed.filter((id) => id !== mafiaId);
    }
  }
  night.confirmed = night.confirmed.filter((id) => id !== playerId);
  if (night.lockedTarget === playerId) night.lockedTarget = null;
  if (night.guard === playerId) night.guard = null;
  delete s.ballots[playerId];
  for (const [voter, votedFor] of Object.entries(s.ballots)) if (votedFor === playerId) delete s.ballots[voter];
  s.voteCandidates = s.voteCandidates.filter((id) => id !== playerId);

  const winner = checkWin(s.players);
  if (winner) {
    s.winner = winner;
    s.paused = false;
    s.pausedAt = null;
    enterPhase(s, 'gameOver', now);
    return { ok: true, state: s, name: me.name, died };
  }
  if (s.phase === 'mafia') updateLock(s, s.pausedAt ?? now);
  return { ok: true, state: s.paused || !isComplete(s) ? s : advance(s, now), name: me.name, died };
}
