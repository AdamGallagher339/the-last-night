import { SKY } from '../art/palette';
import { StreetSet } from '../art/StreetSet';
import { narrationFor } from '../narration/narrationFor';
import { NightTurn } from './NightTurn';
import type { SceneProps } from './types';

/**
 * The Bodyguard's night turn, shown only when that role is enabled. It is deliberately a generic "the town sleeps"
 * scene: it never names the role, and it runs its full length whether or not a Bodyguard is still alive.
 */
export function Watch({ view, now }: SceneProps) {
  return <NightTurn scene="watch" sky={SKY.deepNight} view={view} now={now} text={narrationFor({ id: 'watch', step: 0 }, view)[0] ?? ''} art={<StreetSet />} />;
}
