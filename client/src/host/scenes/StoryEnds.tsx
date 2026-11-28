import { Narration } from '../Narration';
import { Skyline } from '../layers/Skyline';
import { Ending } from './Ending';
import type { SceneProps } from './types';

/** The host ended the game early: no winner, no drama, just a quiet close before the final account. */
export function StoryEnds(props: SceneProps) {
  return (
    <Ending {...props} sky="linear-gradient(#17151c 0%, #08070a 60%, #020202 100%)" art={<Skyline lit={0.06} />}>
      <Narration lineKey="ends" text="The story ends here." className="tv-head" />
    </Ending>
  );
}
