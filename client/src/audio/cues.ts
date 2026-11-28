import type { Phase } from '@tln/shared';
import type { SceneState } from '../host/sceneFor';

/** Looping beds, crossfaded between scenes. */
export type BedId = 'ambience' | 'night' | 'morning' | 'day' | 'tension' | 'victory' | 'defeat';
/** One-shot effects. */
export type StingId = 'suspense' | 'murder' | 'bell' | 'tick';

export interface CueSet {
  bed: BedId | null;
  sting?: { id: StingId; delayMs: number };
}

/** The scene fades in about 0.6 s after the cue, then the lunge lands about 2.7 s into the 3.5 s cinematic. */
const MURDER_STING_DELAY_MS = 3000;

/** Pure map from the scene the TV is showing (id + beat) to what should be heard. */
export function cuesFor(scene: SceneState): CueSet {
  switch (scene.id) {
    case 'intro':
      return { bed: 'ambience' };
    case 'nightfall':
      return scene.step === 0 ? { bed: 'night', sting: { id: 'suspense', delayMs: 0 } } : { bed: 'night' };
    case 'sleeping':
    case 'mafia':
    case 'doctor':
    case 'detective':
      return { bed: 'night' };
    case 'sunrise':
      return { bed: 'morning' };
    case 'murder':
      // Step 0 is the death cinematic; step 1 the headline (also the saved / quiet mornings).
      return scene.step === 0 ? { bed: 'tension', sting: { id: 'murder', delayMs: MURDER_STING_DELAY_MS } } : { bed: 'day' };
    case 'discussion':
      return { bed: 'day' };
    case 'voting':
      return { bed: 'tension' };
    case 'elimination':
      return { bed: 'tension', sting: { id: 'suspense', delayMs: 0 } };
    case 'townVictory':
      return { bed: 'victory' };
    case 'mafiaVictory':
      return { bed: 'defeat' };
    case 'storyEnds':
      return { bed: 'ambience' };
  }
}

/** Tick for each of the last ten seconds of a vote and a bell at zero. Driven by the public `endsAt`. */
export function countdownCue(phase: Phase, secondsLeft: number): 'tick' | 'bell' | null {
  if (phase !== 'voting' && phase !== 'runoff') return null;
  if (secondsLeft === 0) return 'bell';
  return secondsLeft >= 1 && secondsLeft <= 10 ? 'tick' : null;
}
