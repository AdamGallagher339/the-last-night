import {
  advance,
  createGame,
  privateView,
  publicView,
  setConnected,
  submitAction,
  type ActionResult,
  type Difficulty,
  type GameAction,
  type GamePrivateView,
  type GamePublicView,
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
}

export interface GameServiceOptions {
  players: { id: string; name: string }[];
  difficulty: Difficulty;
  clock: Clock;
  sink: GameSink;
  rng?: Rng;
}

/**
 * One per room. Owns the GameState and the single phase timer; every change goes through the pure engine,
 * then the new views are published. All rules live in the engine; this class only schedules and delivers.
 */
export class GameService {
  private state: GameState;
  private timer: unknown;
  private disposed = false;

  constructor(private readonly options: GameServiceOptions) {
    this.state = createGame({
      players: options.players,
      difficulty: options.difficulty,
      rng: options.rng,
      now: options.clock.now(),
    });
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
    this.options.sink.publishPublic(publicView(this.state));
  }

  dispose(): void {
    this.disposed = true;
    if (this.timer !== undefined) this.options.clock.clearTimeout(this.timer);
    this.timer = undefined;
  }

  private commit(next: GameState): void {
    this.state = next;
    this.schedule();
    const { sink } = this.options;
    sink.publishPublic(publicView(next));
    for (const p of next.players) sink.publishPrivate(p.id, privateView(next, p.id));
  }

  private schedule(): void {
    const { clock } = this.options;
    if (this.timer !== undefined) clock.clearTimeout(this.timer);
    this.timer = undefined;
    if (this.state.endsAt === null) return;
    const delay = Math.max(0, this.state.endsAt - clock.now());
    this.timer = clock.setTimeout(() => {
      this.timer = undefined;
      if (!this.disposed) this.commit(advance(this.state, clock.now()));
    }, delay);
  }
}
