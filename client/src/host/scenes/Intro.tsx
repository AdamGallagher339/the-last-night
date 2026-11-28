import { Narration } from '../Narration';
import { Frame } from '../layers/Frame';
import { Skyline } from '../layers/Skyline';
import type { SceneProps } from './types';

export const INTRO_TEXT = [
  '1927. The town of Blackwood was once a peaceful place.',
  'Behind its quiet streets and beautiful storefronts, something sinister has taken hold.',
  'Whispers of corruption have spread through the town.',
  'Someone among you is not who they claim to be.',
] as const;

export function Intro({ step }: SceneProps) {
  return (
    <Frame sky="linear-gradient(#1b1410, #0a0908 80%)" smoke art={<Skyline lit={0.5} />}>
      <Narration lineKey={step} text={INTRO_TEXT[step] ?? INTRO_TEXT[0]} className="tv-head" />
    </Frame>
  );
}
