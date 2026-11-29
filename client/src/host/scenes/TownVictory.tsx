import { motion } from 'framer-motion';
import { FogBank } from '../art/Fog';
import { NewsPaper } from '../art/NewsPaper';
import { SKY } from '../art/palette';
import { ART_FOR_SCENE } from '../art/sceneArt';
import { Birds, Clouds, SunDisc, SunRays } from '../art/Sky';
import { Skyline } from '../art/Skyline';
import { narrationFor } from '../narration/narrationFor';
import { Narration } from '../Narration';
import { Ending } from './Ending';
import type { SceneProps } from './types';

/** Dawn breaks over a cleansed town: the sun clears the skyline, rays turn, the morning paper has the news. */
export function TownVictory(props: SceneProps) {
  const [headline, subline] = narrationFor({ id: 'townVictory', step: 0 }, props.view);
  return (
    <Ending
      {...props}
      sky={SKY.dawn}
      set={ART_FOR_SCENE.townVictory}
      art={
        <>
          <motion.div className="absolute inset-0" initial={{ y: '14vh', opacity: 0.6 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 7, ease: 'easeOut' }}>
            <SunRays y={50} size={160} />
            <SunDisc y={44} size={22} />
          </motion.div>
          <Clouds color="255, 205, 150" />
          <Birds />
          <Birds className="right-[14%] top-[14%] w-[10vw]" />
          <Skyline tone="dawn" lit={0} train={false} />
          <FogBank y={92} height={20} opacity={0.3} color="255, 225, 185" />
        </>
      }
    >
      <NewsPaper />
      <div className="-translate-y-[8vh]">
        <Narration lineKey="town" text={headline ?? ''} className="tv-head" />
        <p className="tv-body tv-glow mt-[2vw] italic">{subline}</p>
      </div>
    </Ending>
  );
}
