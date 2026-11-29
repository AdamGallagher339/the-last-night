import {
  advance,
  cancelAction,
  type PortraitId,
  createGame,
  endGame,
  forceAdvance,
  pauseGame,
  removePlayerFromGame,
  restartPhase,
  resumeGame,
  skipCinematic,
  privateView,
  publicView,
  setConnected,
  submitAction,
  type ActionResult,
  type AdminResult,
  type EngineFail,
  type Difficulty,
  type GameAction,
  type GamePrivateView,
  type GamePublicView,
  type GameSettings,
  type GameState,
  type Rng,
} from '@tln/shared';
import type { Clock } from './clock';

/** Where views go. The socket layer implements this; the service knows nothing about sockets. */
export interface GameSink {
  /** To the host and every joined player of the room. */
  publishPublic(view: GamePublicView): void;
  /** To exactly one player's own socket. */
  publishPrivate(playerId: string, view: GamePrivateView): void;
  /** A one-line public announcement (e.g. "X has left Blackwood."). Never carries game secrets. */
  publishNotice?(text: string): void;
}

/** Result of a host admin call. */
export type AdminOutcome = { ok: true } | EngineFail;

/** A phase handler that keeps throwing is retried this many times, then the game ends rather than hanging. */
const MAX_TICK_FAILURES = 3;
const RETRY_MS = 1000;

export interface GameServiceOptions {
  players: { id: string; name: string; portrait?: PortraitId }[];
  difficulty: Difficulty;
  /** Timers and Mafia count; omit for the defaults. */
  settings?: GameSettings;
  clock: Clock;
  sink: GameSink;
  rng?: Rng;
  /** Restart recovery: continue from this saved state instead of creating a new game. Everyone starts disconnected. */
  initialState?: GameState;
  /** Called once when the game moves into gameOver (not for a game restored already over). */
  onGameOver?: (state: GameState) => void;
  /** Where errors go (default `console.error`). */
  logger?: (message: string, error: unknown) => void;
}

/**
 * One per room. Owns the GameState and the single phase timer; every change goes through the pure engine,
 * then the new views are published. All rules live in the engine; this class only schedules and delivers.
 */
export class GameService {
  private state: GameState;
  private timer: unknown;
  private disposed = false;
  private failures = 0;

  constructor(private readonly options: GameServiceOptions) {
    this.state = options.initialState
      ? { ...options.initialState, players: options.initialState.players.map((p) => ({ ...p, connected: false })) }
      : createGame({
          players: options.players,
          difficulty: options.difficulty,
          settings: options.settings,
          rng: options.rng,
          now: options.clock.now(),
        });
  }

  /** The full engine state (secret; server-side only). Saved to the room store, never sent to a client. */
  get snapshot(): GameState {
    return this.state;
  }

  start(): this {
    this.commit(this.state);
    return this;
  }

  get phase() {
    return this.state.phase;
  }
  get isOver(): boolean {
    return this.state.phase === 'gameOver';
  }

  publicView(): GamePublicView {
    return publicView(this.state);
  }
  privateView(playerId: string): GamePrivateView | undefined {
    return this.state.players.some((p) => p.id === playerId) ? privateView(this.state, playerId) : undefined;
  }

  /** Validates and applies a player action. On failure nothing changes and nothing is published. */
  act(playerId: string, action: GameAction): ActionResult {
    if (this.disposed) return { ok: false, code: 'wrong-phase', message: 'The game is closed.' };
    const result = submitAction(this.state, playerId, action, this.options.clock.now());
    if (result.ok) this.commit(result.state);
    return result;
  }

  /** Connection flag for the public player list. Does not affect game rules (decision #9). */
  setConnected(playerId: string, connected: boolean): void {
    if (this.disposed) return;
    this.state = setConnected(this.state, playerId, connected);
    this.safely('publish connection change', () => this.options.sink.publishPublic(publicView(this.state)));
  }

  // ---- Host administration. Each call validates through the pure engine and publishes like any other change. ----
  pause = (): AdminOutcome => this.admin((s, now) => pauseGame(s, now));
  resume = (): AdminOutcome => this.admin((s, now) => resumeGame(s, now));
  restartPhase = (): AdminOutcome => this.admin((s, now) => restartPhase(s, now));
  skipCinematic = (): AdminOutcome => this.admin((s, now) => skipCinematic(s, now));
  advancePhase = (): AdminOutcome => this.admin((s, now) => forceAdvance(s, now));
  cancelAction = (): AdminOutcome => this.admin((s, now) => cancelAction(s, now));
  endGame = (): AdminOutcome => this.admin((s, now) => endGame(s, now));

  /** Removes a disconnected player; a living one dies silently and the room is told only that they left. */
  removePlayer(playerId: string): AdminOutcome {
    let announce: string | undefined;
    const outcome = this.admin((s, now) => {
      const r = removePlayerFromGame(s, playerId, now);
      if (r.ok && r.died) announce = `${r.name} has left Blackwood.`;
      return r;
    });
    if (outcome.ok && announce) this.safely('publish notice', () => this.options.sink.publishNotice?.(announce!));
    return outcome;
  }

  dispose(): void {
    this.disposed = true;
    if (this.timer !== undefined) this.options.clock.clearTimeout(this.timer);
    this.timer = undefined;
  }

  private admin(fn: (state: GameState, now: number) => AdminResult): AdminOutcome {
    if (this.disposed) return { ok: false, code: 'wrong-phase', message: 'The game is closed.' };
    const result = fn(this.state, this.options.clock.now());
    if (!result.ok) return result;
    this.commit(result.state);
    return { ok: true };
  }

  /** State and timer first, then publishing: a sink that throws can never stop the game. */
  private commit(next: GameState): void {
    const wasOver = this.state.phase === 'gameOver';
    this.state = next;
    this.schedule();
    const { sink } = this.options;
    this.safely('publish public view', () => sink.publishPublic(publicView(next)));
    for (const p of next.players) this.safely('publish private view', () => sink.publishPrivate(p.id, privateView(next, p.id)));
    if (next.phase === 'gameOver' && !wasOver) this.safely('game over hook', () => this.options.onGameOver?.(next));
  }

  private schedule(): void {
    const { clock } = this.options;
    if (this.timer !== undefined) clock.clearTimeout(this.timer);
    this.timer = undefined;
    if (this.state.endsAt === null || this.state.paused) return;
    this.arm(Math.max(0, this.state.endsAt - clock.now()));
  }

  private arm(delay: number): void {
    this.timer = this.options.clock.setTimeout(() => {
      this.timer = undefined;
      if (!this.disposed) this.tick();
    }, delay);
  }

  /** Timer expiry. If the engine throws, retry; after repeated failures end the game so the table is never stuck. */
  private tick(): void {
    try {
      const next = advance(this.state, this.options.clock.now());
      this.failures = 0;
      this.commit(next);
    } catch (error) {
      this.log('phase advance failed', error);
      if (++this.failures >= MAX_TICK_FAILURES) return this.forceEnd();
      this.arm(RETRY_MS);
    }
  }

  private forceEnd(): void {
    this.state = { ...this.state, phase: 'gameOver', endsAt: null, paused: false, pausedAt: null, winner: null };
    this.safely('publish forced end', () => this.options.sink.publishPublic(publicView(this.state)));
  }

  private safely(what: string, fn: () => void): void {
    try {
      fn();
    } catch (error) {
      this.log(what, error);
    }
  }

  private log(what: string, error: unknown): void {
    (this.options.logger ?? ((m, e) => console.error(`[game] ${m}:`, e)))(what, error);
  }
}
