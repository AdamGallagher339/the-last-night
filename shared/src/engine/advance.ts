import { END_EARLY_ON_ACTION } from './config';
import { fail, type ActionResult, type EngineFail, type GameAction } from './actions';
import { submitGhostChat } from './ghost';
import { bodyguardGuard, detectiveInvestigate, doctorProtect, mafiaChat, mafiaConfirm, mafiaPick, resolveNight } from './night';
import { mayorReveal } from './mayor';
import { clone, emptyNight, enterPhase, findPlayer, type GameState } from './state';
import { allLivingVoted, castVote, closeVoting, isVotingPhase, startVoting } from './vote';
import { checkWin } from './win';

function startNight(s: GameState, now: number): void {
  s.nightNumber += 1;
  s.night = emptyNight();
  s.morning = null;
  s.voteRounds = [];
  s.voteCandidates = [];
  s.ballots = {};
  s.eliminatedId = null;
  enterPhase(s, 'nightfall', now);
}

function endNight(s: GameState, now: number): void {
  enterPhase(s, 'resolution', now);
  resolveNight(s);
  enterPhase(s, 'morning', now);
}

/** After a morning or an elimination: game over if someone has won, otherwise `next`. */
function winOr(s: GameState, now: number, next: () => void): void {
  const winner = checkWin(s.players);
  if (winner) {
    s.winner = winner;
    enterPhase(s, 'gameOver', now);
  } else next();
}

/**
 * Moves to the next phase (timer expiry, early completion, or a host force-advance). Pure: returns a new state.
 *
 * `resolution` is instantaneous: leaving `detective` resolves the night and lands directly in `morning`.
 * The Doctor and Detective phases run their full timer even when that role is dead, so the TV cannot tell.
 */
export function advance(state: GameState, now: number): GameState {
  const s = clone(state);
  switch (s.phase) {
    case 'intro':
      startNight(s, now);
      break;
    case 'nightfall':
      enterPhase(s, 'mafia', now);
      break;
    case 'mafia': // no unanimity by the timer → lockedTarget stays null → no kill
      enterPhase(s, 'doctor', now);
      break;
    case 'doctor':
      enterPhase(s, 'detective', now);
      break;
    case 'detective':
      if (s.settings.bodyguard) enterPhase(s, 'watch', now);
      else endNight(s, now);
      break;
    case 'watch':
      endNight(s, now);
      break;
    case 'morning':
      winOr(s, now, () => enterPhase(s, 'discussion', now));
      break;
    case 'discussion':
      startVoting(s, now);
      break;
    case 'voting':
    case 'runoff':
      closeVoting(s, now);
      break;
    case 'elimination':
      if (s.eliminatedId && findPlayer(s, s.eliminatedId)?.role === 'jester') {
        s.winner = 'jester'; // voted out by the town: the Jester wins alone
        enterPhase(s, 'gameOver', now);
        break;
      }
      winOr(s, now, () => startNight(s, now));
      break;
    case 'lobby':
    case 'resolution':
    case 'gameOver':
      break;
  }
  return s;
}

/** True when the current phase has nothing left to wait for. */
export function isComplete(s: GameState): boolean {
  if (isVotingPhase(s)) return allLivingVoted(s);
  switch (s.phase) {
    case 'mafia':
      return END_EARLY_ON_ACTION.mafia && s.night.lockedTarget !== null;
    case 'doctor':
      return END_EARLY_ON_ACTION.doctor && s.night.protect !== null;
    case 'detective':
      return END_EARLY_ON_ACTION.detective && s.night.investigation !== null;
    default:
      return false;
  }
}

function apply(s: GameState, id: string, a: GameAction, now: number): EngineFail | undefined {
  const me = findPlayer(s, id)!;
  switch (a.type) {
    case 'mafia:chat':
      return mafiaChat(s, me, a, now);
    case 'mafia:pick':
      return mafiaPick(s, me, a);
    case 'mafia:confirm':
      return mafiaConfirm(s, me, now);
    case 'doctor:protect':
      return doctorProtect(s, me, a);
    case 'detective:investigate':
      return detectiveInvestigate(s, me, a);
    case 'bodyguard:guard':
      return bodyguardGuard(s, me, a);
    case 'mayor:reveal':
      return mayorReveal(s, me);
    case 'vote:cast':
      return castVote(s, me, a);
    default:
      return fail('bad-request', 'Unknown action.');
  }
}

/** Applies a player action. Every rule (alive, role, phase, target) is validated here, never by the caller. */
export function submitAction(state: GameState, playerId: string, action: GameAction, now: number): ActionResult {
  const me = findPlayer(state, playerId);
  if (!me) return fail('no-such-player', 'You are not in this game.');
  if (state.paused) return fail('paused', 'The story is paused.');
  if (action.type === 'ghost:chat') return submitGhostChat(state, me, action, now);
  if (!me.alive) return fail('dead', 'The dead cannot act.');
  const s = clone(state);
  const err = apply(s, playerId, action, now);
  if (err) return err;
  return { ok: true, state: isComplete(s) ? advance(s, now) : s };
}
