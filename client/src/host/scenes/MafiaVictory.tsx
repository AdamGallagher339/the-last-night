import { motion } from 'framer-motion';
import { narrationFor } from '../narration/narrationFor';
import { Narration } from '../Narration';
import { Skyline } from '../layers/Skyline';
import { Ending } from './Ending';
import type { SceneProps } from './types';

/** Blackwood falls: a blood-red sky and a dark town. The one place dark red is used for drama. */
export function MafiaVictory(props: SceneProps) {
  const [headline, subline] = narrationFor({ id: 'mafiaVictory', step: 0 }, props.view);
  return (
    <Ending
      {...props}
      sky="linear-gradient(#5c1a28 0%, #2a0a10 50%, #030202 100%)"
      art={
        <>
          <motion.div
            className="absolute left-1/2 top-[2%] h-[19vw] w-[19vw] -translate-x-1/2 rounded-full bg-blood"
            style={{ boxShadow: '0 0 12vw 6vw rgba(122, 20, 20, 0.6)' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.9 }}
            transition={{ duration: 4 }}
          />
          <Skyline lit={0.05} />
        </>
      }
    >
      <Narration lineKey="mafia" text={headline ?? ''} className="tv-head tv-red" />
      <p className="tv-body tv-glow mt-[2vw] italic text-cream/80">{subline}</p>
    </Ending>
  );
}
