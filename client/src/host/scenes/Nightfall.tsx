import { narrationFor } from '../narration/narrationFor';
import { Narration } from '../Narration';
import { Frame } from '../layers/Frame';
import { Skyline } from '../layers/Skyline';
import type { SceneProps } from './types';

export function Nightfall({ view, step }: SceneProps) {
  return (
    <Frame sky="linear-gradient(#3a2216 0%, #14100d 45%, #050505 100%)" art={<Skyline lit={0.2} />}>
      <Narration lineKey={step} text={(narrationFor({ id: 'nightfall', step }, view)[0] ?? '')} className="tv-head" />
    </Frame>
  );
}
