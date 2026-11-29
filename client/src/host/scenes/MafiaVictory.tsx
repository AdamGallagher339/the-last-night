import { motion } from 'framer-motion';
import { FogBank } from '../art/Fog';
import { SKY } from '../art/palette';
import { ART_FOR_SCENE } from '../art/sceneArt';
import { Clouds, Stars } from '../art/Sky';
import { Skyline } from '../art/Skyline';
import { narrationFor } from '../narration/narrationFor';
import { Narration } from '../Narration';
import { Ending } from './Ending';
import type { SceneProps } from './types';

/** Blackwood falls: a blood-red moon, the city swallowed by fog, windows burning red. The one place dark red is used for drama. */
export function MafiaVictory(props: SceneProps) {
  const [headline, subline] = narrationFor({ id: 'mafiaVictory', step: 0 }, props.view);
  return (
    <Ending
      {...props}
      sky={SKY.ruin}
      set={ART_FOR_SCENE.mafiaVictory}
      art={
        <>
          <Stars count={40} />
          <motion.div
            className="absolute left-[50%] top-[16%] h-[18vw] w-[18vw] -translate-x-1/2 rounded-full"
            style={{ background: 'radial-gradient(circle, #b02a2a 0%, #7a1414 45%, rgba(122, 20, 20, 0) 70%)' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.95 }}
            transition={{ duration: 4 }}
          />
          <Clouds color="90, 20, 28" />
          <Skyline tone="ruin" lit={1} train={false} />
          <FogBank y={62} height={40} opacity={0.34} color="150, 110, 115" />
          <FogBank y={80} height={36} opacity={0.5} color="170, 130, 130" slow />
          <FogBank y={96} height={30} opacity={0.6} color="190, 150, 150" />
        </>
      }
    >
      <Narration lineKey="mafia" text={headline ?? ''} className="tv-head tv-red" />
      <p className="tv-body tv-glow mt-[2vw] italic text-cream/80">{subline}</p>
    </Ending>
  );
}
