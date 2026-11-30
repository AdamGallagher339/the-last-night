import type { RoleId } from '../roles/registry';
import { getRole } from '../roles/registry';
import type { Team, Winner } from '../roles/types';
import type { Difficulty } from '../views';
import { nextFreePortrait, type PortraitId } from '../portraits';
import { DEFAULT_SETTINGS, phaseSeconds, resolveMafiaCount, type GameSettings } from '../settings';
import { distribute, type Rng } from './distribute';
import type { HistoryEvent } from './history';

/**
 * Game state is plain JSON. Engine functions never mutate their input: they clone first, so a state value can be
 * shared, compared and replayed freely. Time is always passed in (`now`, epoch ms); the engine has no timers.
 */
export type Phase =
  | 'lobby'
  | 'intro'
  | 'nightfall'
  | 'mafia'
  | 'doctor'
  | 'detective'
  /** The Bodyguard turn; only exists when that role is enabled. Fixed length, never ends early. */
  | 'watch'
  | 'resolution'
  | 'morning'
  | 'discussion'
  | 'voting'
  | 'runoff'
  | 'elimination'
  | 'gameOver';

export interface GamePlayer {
  id: string;
  name: string;
  portrait: PortraitId;
  role: RoleId;
  alive: boolean;
  connected: boolean;
}

export interface ChatMessage {
  seq: number;
  playerId: string;
  name: string;
  text: string;
  at: number;
}

export interface DetectiveResult {
  targetId: string;
  targetName: string;
  kind: 'verdict' | 'clue';
  text: string;
}

/** One past investigation, kept for the whole game in the Detective's private view only. */
export interface CasebookEntry extends DetectiveResult {
  night: number;
}

export interface NightState {
  /** mafia player id → chosen victim. */
  picks: Record<string, string>;
  /** Mafia ids that confirmed their current pick. */
  confirmed: string[];
  chat: ChatMessage[];
  /** Per-player timestamps of recent chat messages (rate limit). */
  chatTimes: Record<string, number[]>;
  chatSeq: number;
  /** Set when every living mafia confirmed the same target. */
  lockedTarget: string | null;
  protect: string | null;
  /** The Bodyguard's guarded player. */
  guard: string | null;
  investigation: DetectiveResult | null;
}

export type { Winner };
export type MorningOutcome = { kind: 'killed'; playerId: string } | { kind: 'saved' } | { kind: 'quiet' };

export type VoteOutcome = { kind: 'eliminated'; playerId: string } | { kind: 'runoff'; candidates: string[] } | { kind: 'none' };

/** One closed voting round. Published only after the round ends. `votedFor: null` = abstained. */
export interface VoteRound {
  round: 'main' | 'runoff';
  /** weight is present only when it is not 1 (a revealed Mayor). */
  votes: { voterId: string; votedFor: string | null; weight?: number }[];
  tally: { playerId: string; count: number }[];
  outcome: VoteOutcome;
}

export interface GameState {
  difficulty: Difficulty;
  /** Host-chosen timers and Mafia count, fixed for the whole game (public). */
  settings: GameSettings;
  nightNumber: number;
  phase: Phase;
  /** Epoch ms when the phase ends; null at gameOver. */
  endsAt: number | null;
  /** Host pause. While paused there is no timer and player actions are rejected. */
  paused: boolean;
  /** Epoch ms the pause began (null when running). `endsAt` is left as it was and shifted on resume. */
  pausedAt: number | null;
  players: GamePlayer[];
  /** Every Detective result so far (secret; never in the public view). */
  casebook: CasebookEntry[];
  night: NightState;
  morning: MorningOutcome | null;
  /** voter → target for the round in progress. */
  ballots: Record<string, string>;
  voteCandidates: string[];
  voteRounds: VoteRound[];
  /** Set while in `elimination`; null = nobody eliminated. */
  eliminatedId: string | null;
  winner: Winner | null;
  /** Id of the Mayor once revealed (public); their ballot then weighs 2. */
  mayorRevealed: string | null;
  /** Dead players' chat (secret from the living and the TV; only ghosts' private views carry it). */
  ghostChat: GhostChatState;
  /** Append-only record of the game; published only at game over (see history.ts). */
  history: HistoryEvent[];
}

export interface GhostChatState {
  messages: ChatMessage[];
  /** Per-player timestamps of recent messages (rate limit). */
  times: Record<string, number[]>;
  seq: number;
}

export const emptyNight = (): NightState => ({
  picks: {},
  confirmed: [],
  chat: [],
  chatTimes: {},
  chatSeq: 0,
  lockedTarget: null,
  protect: null,
  guard: null,
  investigation: null,
});

export const clone = <T>(v: T): T => structuredClone(v);

export function enterPhase(s: GameState, phase: Phase, now: number): void {
  s.phase = phase;
  s.endsAt = phase === 'gameOver' || phase === 'lobby' ? null : now + phaseSeconds(s.settings, phase) * 1000;
}

export interface CreateGameInput {
  players: { id: string; name: string; portrait?: PortraitId }[];
  difficulty: Difficulty;
  /** Omit for the defaults. */
  settings?: GameSettings;
  now: number;
  rng?: Rng;
  /** Fixed roles (tests). Omit to distribute randomly. */
  roles?: Record<string, RoleId>;
}

/** Starts a game in the `intro` phase. Throws if the player count is outside 5–20. */
export function createGame({ players, difficulty, now, rng, roles, settings = DEFAULT_SETTINGS }: CreateGameInput): GameState {
  const assigned = roles ?? distribute(players.map((p) => p.id), rng, undefined, resolveMafiaCount(settings, players.length), settings);
  const s: GameState = {
    difficulty,
    settings: { ...settings },
    nightNumber: 0,
    phase: 'intro',
    endsAt: null,
    paused: false,
    pausedAt: null,
    players: players.map((p, i) => ({ id: p.id, name: p.name, portrait: p.portrait ?? nextFreePortrait(players.slice(0, i).map((q) => q.portrait), i), role: assigned[p.id]!, alive: true, connected: true })),
    casebook: [],
    night: emptyNight(),
    morning: null,
    ballots: {},
    voteCandidates: [],
    voteRounds: [],
    eliminatedId: null,
    winner: null,
    mayorRevealed: null,
    ghostChat: { messages: [], times: {}, seq: 0 },
    history: [],
  };
  enterPhase(s, 'intro', now);
  return s;
}

export const findPlayer = (s: GameState, id: string): GamePlayer | undefined => s.players.find((p) => p.id === id);
export const livingPlayers = (s: GameState): GamePlayer[] => s.players.filter((p) => p.alive);
export const teamOf = (p: Pick<GamePlayer, 'role'>): Team => getRole(p.role).team;
export const isMafia = (p: Pick<GamePlayer, 'role'>): boolean => teamOf(p) === 'mafia';
export const isNeutral = (p: Pick<GamePlayer, 'role'>): boolean => teamOf(p) === 'neutral';

/** Updates a player's connection flag (for the public view only; the engine never reads it). */
export function setConnected(state: GameState, playerId: string, connected: boolean): GameState {
  const s = clone(state);
  const p = findPlayer(s, playerId);
  if (p) p.connected = connected;
  return s;
}
