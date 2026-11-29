import { motion } from 'framer-motion';
import { FogBank } from '../art/Fog';
import { SKY } from '../art/palette';
import { ART_FOR_SCENE } from '../art/sceneArt';
import { Birds, Clouds, SunDisc, SunRays } from '../art/Sky';
import { Skyline } from '../art/Skyline';
import { narrationFor } from '../narration/narrationFor';
import { Narration } from '../Narration';
import { Frame } from '../layers/Frame';
import type { SceneProps } from './types';

/** Dawn: the sun climbs behind the skyline, rays fan out, the last lights go out. */
export function Sunrise({ view }: SceneProps) {
  return (
    <Frame
      sky={SKY.dawn}
      set={ART_FOR_SCENE.sunrise}
      drift="pull"
      art={
        <>
          <motion.div className="absolute inset-0" initial={{ y: '16vh', opacity: 0.7 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 8, ease: 'easeOut' }}>
            <SunRays y={56} />
            <SunDisc y={50} size={19} />
          </motion.div>
          <Clouds color="255, 200, 140" />
          <Birds />
          <Skyline tone="dawn" lit={0.1} train={false} />
          <FogBank y={90} height={24} opacity={0.35} color="255, 220, 180" />
        </>
      }
    >
      <div className="-translate-y-[22vh]">
        <Narration lineKey="sunrise" text={narrationFor({ id: 'sunrise', step: 0 }, view)[0] ?? ''} className="tv-head" />
      </div>
    </Frame>
  );
}
