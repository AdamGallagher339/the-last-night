import { PHASE_SECONDS, type GamePublicView } from '@tln/shared';

export type SceneId =
  | 'intro'
  | 'nightfall'
  | 'sleeping'
  | 'mafia'
  | 'doctor'
  | 'detective'
  | 'watch'
  | 'sunrise'
  | 'murder'
  | 'discussion'
  | 'voting'
  | 'elimination'
  | 'townVictory'
  | 'mafiaVictory'
  | 'jesterVictory'
  | 'storyEnds';

/** `step` is the beat inside a scene (intro line, nightfall text, cinematic vs headline, results vs live vote). */
export interface SceneState {
  id: SceneId;
  step: number;
}

export const INTRO_LINES = 4;
/** Beat boundaries in ms from the start of a phase. Scene cross-fades take ~1.5 s, so each beat is given room for that. */
export const BEATS = {
  nightfallEyes: 3_000,
  sunriseKilled: 3_000,
  cinematicEnd: 7_000,
  sunriseOther: 3_500,
  voteResultsEliminated: 5_500,
  voteResultsRunoff: 8_000,
} as const;

/** Milliseconds since the phase began, derived from `endsAt` so a reloaded TV resumes in the right place. */
function elapsedMs(view: GamePublicView, now: number): number {
  if (view.endsAt === null || view.phase === 'lobby' || view.phase === 'gameOver') return 0;
  const total = PHASE_SECONDS[view.phase] * 1000;
  return Math.min(total, Math.max(0, total - (view.endsAt - now)));
}

/** The one place that decides what the TV shows: pure, public data only. */
export function sceneFor(view: GamePublicView, now: number): SceneState {
  const elapsed = elapsedMs(view, now);
  switch (view.phase) {
    case 'intro':
      return { id: 'intro', step: Math.min(INTRO_LINES - 1, Math.floor((elapsed / (PHASE_SECONDS.intro * 1000)) * INTRO_LINES)) };
    case 'nightfall':
      return { id: 'nightfall', step: elapsed >= BEATS.nightfallEyes ? 1 : 0 };
    case 'mafia':
    case 'doctor':
    case 'detective':
    case 'watch':
    case 'discussion':
      return { id: view.phase, step: 0 };
    case 'morning': {
      const killed = view.morning?.kind === 'killed';
      if (elapsed < (killed ? BEATS.sunriseKilled : BEATS.sunriseOther)) return { id: 'sunrise', step: 0 };
      return { id: 'murder', step: killed && elapsed < BEATS.cinematicEnd ? 0 : 1 };
    }
    case 'voting':
      return { id: 'voting', step: 1 };
    case 'runoff':
      return { id: 'voting', step: elapsed < BEATS.voteResultsRunoff ? 0 : 1 };
    case 'elimination':
      return elapsed < BEATS.voteResultsEliminated ? { id: 'voting', step: 0 } : { id: 'elimination', step: 0 };
    case 'gameOver':
      if (view.winner === 'town') return { id: 'townVictory', step: 0 };
      if (view.winner === 'mafia') return { id: 'mafiaVictory', step: 0 };
      if (view.winner === 'jester') return { id: 'jesterVictory', step: 0 };
      return { id: 'storyEnds', step: 0 }; // ended by the host: nobody won
    case 'resolution':
    case 'lobby':
      return { id: 'sleeping', step: 0 };
  }
}
