import { getRole, type RoleId } from '../roles/registry';
import type { RoleDefinition, Team, Winner } from '../roles/types';
import type { GameSettings } from '../settings';
import type { Difficulty } from '../views';
import { ghostView } from './ghost';
import type { HistoryEvent } from './history';
import { mafiaOptions } from './night';
import {
  findPlayer,
  isMafia,
  livingPlayers,
  type CasebookEntry,
  type ChatMessage,
  type DetectiveResult,
  type GameState,
  type MorningOutcome,
  type Phase,
  type VoteRound,
} from './state';
import { isVotingPhase, voteOptions } from './vote';

/** ---- Public view: safe for the TV and every socket. No roles, no night actions, until gameOver. ---- */

export interface PublicPlayer {
  id: string;
  name: string;
  alive: boolean;
  connected: boolean;
}

export interface GameSummary {
  players: { id: string; name: string; role: RoleId; team: Team; alive: boolean }[];
  /** Night-by-night record for the Gazette; exists only inside the game-over summary. */
  history: HistoryEvent[];
}

export interface GamePublicView {
  phase: Phase;
  /** Epoch ms; render countdowns from this. Null at gameOver. */
  endsAt: number | null;
  paused: boolean;
  /** Epoch ms the pause began; clients freeze their clock here so countdowns and beats stop. */
  pausedAt: number | null;
  nightNumber: number;
  difficulty: Difficulty;
  /** The timers and Mafia count the host chose (public; reveals no roles). */
  settings: GameSettings;
  players: PublicPlayer[];
  morning: MorningOutcome | null;
  /** Present while a vote is open: who may be voted for and who has voted (never for whom). */
  voting: { round: 'main' | 'runoff'; candidates: string[]; voted: string[] } | null;
  /** Closed rounds only: who voted for whom, tally, outcome. */
  voteRounds: VoteRound[];
  elimination: { playerId: string | null } | null;
  winner: Winner | null;
  /** The Mayor, once they revealed themselves to the town (public by design); null before. */
  revealedMayorId: string | null;
  /** Roles of everyone — only at gameOver. */
  summary: GameSummary | null;
}

/** The clock a client should draw from: frozen at the pause moment while paused, so countdowns and beats stop. */
export const viewClock = (view: Pick<GamePublicView, 'paused' | 'pausedAt'>, now: number): number =>
  view.paused && view.pausedAt !== null ? view.pausedAt : now;

export function publicView(s: GameState): GamePublicView {
  const over = s.phase === 'gameOver';
  return {
    phase: s.phase,
    endsAt: s.endsAt,
    paused: s.paused,
    pausedAt: s.pausedAt,
    nightNumber: s.nightNumber,
    difficulty: s.difficulty,
    settings: s.settings,
    players: s.players.map((p) => ({ id: p.id, name: p.name, alive: p.alive, connected: p.connected })),
    morning: s.morning,
    voting: isVotingPhase(s)
      ? { round: s.phase === 'runoff' ? 'runoff' : 'main', candidates: s.voteCandidates, voted: Object.keys(s.ballots) }
      : null,
    voteRounds: s.voteRounds,
    elimination: s.phase === 'elimination' ? { playerId: s.eliminatedId } : null,
    winner: over ? s.winner : null,
    revealedMayorId: s.mayorRevealed ?? null,
    summary: over
      ? { players: s.players.map((p) => ({ id: p.id, name: p.name, role: p.role, team: getRole(p.role).team, alive: p.alive })), history: s.history }
      : null,
  };
}

/** ---- Private view: one player's own secrets only. Never sent to the host. ---- */

export interface MafiaPrivate {
  chat: ChatMessage[];
  picks: { playerId: string; targetId: string | null; confirmed: boolean }[];
  lockedTargetId: string | null;
  options: string[];
  canAct: boolean;
}
export interface DoctorPrivate {
  protectingId: string | null;
  options: string[];
  canAct: boolean;
}
export interface BodyguardPrivate {
  guardingId: string | null;
  options: string[];
  canAct: boolean;
}
export interface MayorPrivate {
  revealed: boolean;
  canReveal: boolean;
}
export interface DetectivePrivate {
  /** Every past result, oldest first, for the whole game. */
  casebook: CasebookEntry[];
  result: DetectiveResult | null;
  options: string[];
  canAct: boolean;
}
export interface VotePrivate {
  round: 'main' | 'runoff';
  options: string[];
  myVote: string | null;
  canVote: boolean;
}

/** A ghost's private extras: everything the living cannot know. Built only for dead players, never sent to the TV. */
export interface GhostPrivate {
  roles: { playerId: string; roleId: string; roleName: string; team: Team }[];
  /** Ghost chat history for this game. */
  chat: ChatMessage[];
  casebook: CasebookEntry[];
  /** The night as it happens (night phases only). */
  tonight: {
    mafia: { picks: { playerId: string; targetId: string | null; confirmed: boolean }[]; lockedTargetId: string | null; chat: ChatMessage[] };
    protectingId: string | null;
    guardingId: string | null;
    investigation: DetectiveResult | null;
  } | null;
}

export interface GamePrivateView {
  playerId: string;
  alive: boolean;
  role: RoleDefinition;
  /** Fellow Mafia (living players of the Mafia team only). */
  teammates: { id: string; name: string; alive: boolean }[] | null;
  mafia: MafiaPrivate | null;
  doctor: DoctorPrivate | null;
  detective: DetectivePrivate | null;
  bodyguard: BodyguardPrivate | null;
  mayor: MayorPrivate | null;
  vote: VotePrivate | null;
  /** Non-null for a dead player while the game runs. */
  ghost: GhostPrivate | null;
}

/** Dead players and finished games get their own role only; everything else is in the public view. */
export function privateView(s: GameState, playerId: string): GamePrivateView {
  const me = findPlayer(s, playerId);
  if (!me) throw new Error('Unknown player.');
  const view: GamePrivateView = {
    playerId,
    alive: me.alive,
    role: getRole(me.role),
    teammates: null,
    mafia: null,
    doctor: null,
    detective: null,
    bodyguard: null,
    mayor: null,
    vote: null,
    ghost: null,
  };
  if (getRole(me.role).nightAction === 'investigate') {
    view.detective = { casebook: s.casebook, result: null, options: [], canAct: false };
  }
  if (!me.alive && s.phase !== 'gameOver') view.ghost = ghostView(s);
  if (!me.alive || s.phase === 'gameOver') return view;

  const role = getRole(me.role);
  const night = s.night;
  if (role.nightAction === 'kill') {
    view.teammates = s.players.filter((p) => isMafia(p) && p.id !== me.id).map((p) => ({ id: p.id, name: p.name, alive: p.alive }));
    const canAct = s.phase === 'mafia';
    view.mafia = {
      chat: night.chat,
      picks: livingPlayers(s)
        .filter(isMafia)
        .map((m) => ({ playerId: m.id, targetId: night.picks[m.id] ?? null, confirmed: night.confirmed.includes(m.id) })),
      lockedTargetId: night.lockedTarget,
      options: canAct ? mafiaOptions(s) : [],
      canAct,
    };
  } else if (role.nightAction === 'protect') {
    const canAct = s.phase === 'doctor';
    view.doctor = { protectingId: night.protect, options: canAct ? livingPlayers(s).map((p) => p.id) : [], canAct };
  } else if (role.nightAction === 'investigate') {
    const canAct = s.phase === 'detective' && !night.investigation;
    view.detective = {
      casebook: s.casebook,
      result: night.investigation,
      options: canAct ? livingPlayers(s).filter((p) => p.id !== me.id).map((p) => p.id) : [],
      canAct,
    };
  }
  if (role.nightAction === 'guard') {
    const canAct = s.phase === 'watch';
    view.bodyguard = { guardingId: night.guard ?? null, options: canAct ? livingPlayers(s).filter((p) => p.id !== me.id).map((p) => p.id) : [], canAct };
  }
  if (role.dayAction === 'reveal') {
    const dayPhase = s.phase === 'discussion' || isVotingPhase(s);
    view.mayor = { revealed: s.mayorRevealed === me.id, canReveal: dayPhase && !s.mayorRevealed };
  }
  if (isVotingPhase(s)) {
    const myVote = s.ballots[me.id] ?? null;
    view.vote = {
      round: s.phase === 'runoff' ? 'runoff' : 'main',
      options: myVote ? [] : voteOptions(s, me),
      myVote,
      canVote: !myVote,
    };
  }
  return view;
}
