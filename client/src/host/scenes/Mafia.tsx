import { BackRoom } from '../art/BackRoom';
import { narrationFor } from '../narration/narrationFor';
import { NightTurn } from './NightTurn';
import type { SceneProps } from './types';

export function Mafia({ view, now }: SceneProps) {
  return <NightTurn scene="mafia" view={view} now={now} text={narrationFor({ id: 'mafia', step: 0 }, view)[0] ?? ''} art={<BackRoom />} />;
}
