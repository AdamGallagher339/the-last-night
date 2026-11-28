import { narrationFor } from '../narration/narrationFor';
import { Narration } from '../Narration';
import { Frame } from '../layers/Frame';
import { Skyline } from '../layers/Skyline';
import type { SceneProps } from './types';

export function Intro({ view, step }: SceneProps) {
  return (
    <Frame sky="linear-gradient(#1b1410, #0a0908 80%)" smoke art={<Skyline lit={0.5} />}>
      <Narration lineKey={step} text={(narrationFor({ id: 'intro', step }, view)[0] ?? '')} className="tv-head" />
    </Frame>
  );
}
