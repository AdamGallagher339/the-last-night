import { DetectiveOffice } from '../art/DetectiveOffice';
import { narrationFor } from '../narration/narrationFor';
import { NightTurn } from './NightTurn';
import type { SceneProps } from './types';

export function Detective({ view, now }: SceneProps) {
  return <NightTurn scene="detective" view={view} now={now} text={narrationFor({ id: 'detective', step: 0 }, view)[0] ?? ''} art={<DetectiveOffice />} />;
}
