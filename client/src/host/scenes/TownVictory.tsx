import { motion } from 'framer-motion';
import { narrationFor } from '../narration/narrationFor';
import { Narration } from '../Narration';
import { Skyline } from '../layers/Skyline';
import { Ending } from './Ending';
import type { SceneProps } from './types';

/** Dawn over a cleansed town: warm gold, rising light. */
export function TownVictory(props: SceneProps) {
  const [headline, subline] = narrationFor({ id: 'townVictory', step: 0 }, props.view);
  return (
    <Ending
      {...props}
      sky="linear-gradient(#f0c477 0%, #a8683a 45%, #2a1a14 100%)"
      art={
        <>
          <motion.div
            className="absolute left-1/2 top-[2%] h-[20vw] w-[20vw] -translate-x-1/2 rounded-full bg-[#fff0c4]"
            style={{ boxShadow: '0 0 14vw 8vw rgba(255, 224, 150, 0.55)' }}
            initial={{ scale: 0.6, opacity: 0.4 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 5 }}
          />
          <Skyline lit={0} />
        </>
      }
    >
      <Narration lineKey="town" text={headline ?? ''} className="tv-head" />
      <p className="tv-body tv-glow mt-[2vw] italic">{subline}</p>
    </Ending>
  );
}
