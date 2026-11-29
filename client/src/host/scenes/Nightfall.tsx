import { motion } from 'framer-motion';
import { FogBank } from '../art/Fog';
import { ART_FOR_SCENE } from '../art/sceneArt';
import { SKY } from '../art/palette';
import { Clouds, Moon, Stars } from '../art/Sky';
import { Skyline } from '../art/Skyline';
import { narrationFor } from '../narration/narrationFor';
import { Narration } from '../Narration';
import { Frame } from '../layers/Frame';
import type { SceneProps } from './types';

/** Dusk deepening into night: the moon climbs, windows go dark one by one. */
export function Nightfall({ view, step }: SceneProps) {
  return (
    <Frame
      sky={SKY.dusk}
      set={ART_FOR_SCENE.nightfall}
      drift="pull"
      art={
        <>
          <motion.div className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 8 }}>
            <Stars count={60} />
          </motion.div>
          <motion.div className="absolute inset-0" initial={{ y: '14vh', opacity: 0.5 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 9, ease: 'easeOut' }}>
            <Moon x={30} y={20} size={9} />
          </motion.div>
          <Clouds color="70, 40, 50" />
          <Skyline tone="dusk" lit={0.35} />
          <FogBank y={92} height={20} opacity={0.3} />
        </>
      }
    >
      <Narration lineKey={step} text={narrationFor({ id: 'nightfall', step }, view)[0] ?? ''} className="tv-head" />
    </Frame>
  );
}
