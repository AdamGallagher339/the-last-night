import { DoctorRounds } from '../art/DoctorRounds';
import { SKY } from '../art/palette';
import { narrationFor } from '../narration/narrationFor';
import { NightTurn } from './NightTurn';
import type { SceneProps } from './types';

export function Doctor({ view, now }: SceneProps) {
  return <NightTurn scene="doctor" sky={SKY.deepNight} view={view} now={now} text={narrationFor({ id: 'doctor', step: 0 }, view)[0] ?? ''} art={<DoctorRounds />} />;
}
