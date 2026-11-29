import { PORTRAIT_IDS, DEFAULT_SETTINGS, PHASE_SECONDS, type GamePublicView, type Phase, type PublicPlayer } from '@tln/shared';

export const NOW = 1_000_000;

export const NAMES = ['Alice', 'Bertie', 'Clara', 'Dmitri', 'Elsie', 'Finn'];

export const players = (dead: string[] = []): PublicPlayer[] =>
  NAMES.map((name, i) => ({ id: name.toLowerCase(), name, portrait: PORTRAIT_IDS[i]!, alive: !dead.includes(name.toLowerCase()), connected: true }));

/** A public view `elapsedMs` into `phase` (phases with a duration only). */
export function fixture(phase: Phase, elapsedMs = 0, extra: Partial<GamePublicView> = {}): GamePublicView {
  const seconds = phase in PHASE_SECONDS ? PHASE_SECONDS[phase as keyof typeof PHASE_SECONDS] : 0;
  return {
    phase,
    endsAt: phase === 'gameOver' || phase === 'lobby' ? null : NOW + seconds * 1000 - elapsedMs,
    paused: false,
    pausedAt: null,
    nightNumber: 1,
    difficulty: 'normal',
    settings: DEFAULT_SETTINGS,
    players: players(),
    morning: null,
    voting: null,
    voteRounds: [],
    elimination: null,
    winner: null,
    revealedMayorId: null,
    summary: null,
    ...extra,
  };
}
