import { narrationFor } from '../narration/narrationFor';
import { Narration } from '../Narration';
import { Skyline } from '../layers/Skyline';
import { Ending } from './Ending';
import type { SceneProps } from './types';

/** The host ended the game early: no winner, no drama, just a quiet close before the final account. */
export function StoryEnds(props: SceneProps) {
  const [line] = narrationFor({ id: 'storyEnds', step: 0 }, props.view);
  return (
    <Ending {...props} sky="linear-gradient(#17151c 0%, #08070a 60%, #020202 100%)" art={<Skyline lit={0.06} />}>
      <Narration lineKey="ends" text={line ?? ''} className="tv-head" />
    </Ending>
  );
}
