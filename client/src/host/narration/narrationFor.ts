import type { GamePublicView } from '@tln/shared';
import type { SceneState } from '../sceneFor';

export const INTRO_TEXT = [
  '1927. The town of Blackwood was once a peaceful place.',
  'Behind its quiet streets and beautiful storefronts, something sinister has taken hold.',
  'Whispers of corruption have spread through the town.',
  'Someone among you is not who they claim to be.',
] as const;

const NIGHTFALL = ['THE TOWN IS FALLING ASLEEP...', 'EVERYONE CLOSE YOUR EYES.'] as const;

const nameOf = (view: GamePublicView, id: string | null | undefined, fallback = 'Someone'): string =>
  (id && view.players.find((p) => p.id === id)?.name) || fallback;

const joinNames = (view: GamePublicView, ids: string[], word: string): string => ids.map((id) => nameOf(view, id, 'Unknown')).join(` ${word} `);

/**
 * The single source of the TV's story text for a scene/beat. Scene components render from it and the Narrator
 * speaks it, so what is seen and what is heard cannot diverge. Built from the public view only, so it can never
 * carry a secret. Countdowns, lobby lists, the QR/URL and the final role table are deliberately not here.
 */
export function narrationFor(scene: SceneState, view: GamePublicView): string[] {
  switch (scene.id) {
    case 'intro':
      return [INTRO_TEXT[scene.step] ?? INTRO_TEXT[0]];
    case 'nightfall':
      return [NIGHTFALL[scene.step] ?? NIGHTFALL[0]];
    case 'mafia':
      return ['THE MAFIA ARE DECIDING...'];
    case 'doctor':
      return ['THE DOCTOR IS MAKING THEIR ROUNDS...'];
    case 'detective':
      return ['THE DETECTIVE IS INVESTIGATING...'];
    case 'watch':
      return ['THE TOWN SLEEPS...']; // generic on purpose: the screen never says whose turn it is
    case 'sunrise':
      return ['THE SUN RISES OVER BLACKWOOD...'];
    case 'murder': {
      const m = view.morning;
      if (m?.kind === 'killed') {
        if (scene.step === 0) return []; // the death cinematic plays in silence
        return ['THE TOWN HAS AWAKENED TO TERRIBLE NEWS.', `${nameOf(view, m.playerId).toUpperCase()} WAS FOUND DEAD THIS MORNING.`];
      }
      if (m?.kind === 'saved') return ['LAST NIGHT, SOMEONE WAS TARGETED...', '...BUT THE TOWN HAS BEEN SPARED.'];
      return ['The night passed in unusual silence.'];
    }
    case 'discussion':
      return ['THE TOWN IS AWAKE.'];
    case 'voting': {
      if (scene.step === 0) {
        const outcome = view.voteRounds[view.voteRounds.length - 1]?.outcome;
        const head = 'THE TOWN HAS SPOKEN.';
        if (outcome?.kind === 'eliminated') return [head, `${nameOf(view, outcome.playerId)} has the most votes.`];
        if (outcome?.kind === 'runoff') return [head, `A tie between ${joinNames(view, outcome.candidates, 'and')}.`];
        return outcome ? [head, 'No one has enough votes.'] : [head];
      }
      const live = view.voting;
      if (live?.round === 'runoff') return ['A TIE. VOTE AGAIN.', joinNames(view, live.candidates, 'or')];
      return ['CAST YOUR VOTES.'];
    }
    case 'elimination': {
      const id = view.elimination?.playerId ?? null;
      return id ? [`${nameOf(view, id).toUpperCase()} HAS BEEN ELIMINATED.`, 'The town has made its choice.'] : ['NO ONE WAS ELIMINATED.'];
    }
    case 'townVictory':
      return ['THE TOWN HAS WON.', 'The Mafia have been rooted out of Blackwood.'];
    case 'mafiaVictory':
      return ['THE MAFIA HAS TAKEN BLACKWOOD.', 'By dawn, no one was left to stop them.'];
    case 'jesterVictory':
      return ['THE JESTER HAS WON.', 'The town was made a fool of.'];
    case 'storyEnds':
      return ['The story ends here.'];
    case 'sleeping':
      return [];
  }
}
