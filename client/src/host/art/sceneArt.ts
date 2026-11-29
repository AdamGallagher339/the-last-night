import type { SceneId } from '../sceneFor';

export type ArtSet = 'skyline' | 'street' | 'backroom' | 'rounds' | 'office' | 'square' | 'courthouse' | 'dawn' | 'victory' | 'fog' | 'alley' | 'lobby' | 'doorway' | 'doctorBag' | 'milkCart' | 'catFence';

/**
 * Which set piece backs each scene. Chosen by scene id alone, never by game state, so a night scene looks
 * the same whether or not the Doctor or Detective is still alive.
 */
export const ART_FOR_SCENE: Record<SceneId, ArtSet> = {
  intro: 'skyline',
  nightfall: 'skyline',
  sleeping: 'street',
  mafia: 'backroom',
  doctor: 'rounds',
  detective: 'office',
  watch: 'street',
  sunrise: 'dawn',
  murder: 'street',
  discussion: 'square',
  voting: 'square',
  elimination: 'courthouse',
  townVictory: 'victory',
  mafiaVictory: 'fog',
  jesterVictory: 'skyline',
  storyEnds: 'skyline',
};
