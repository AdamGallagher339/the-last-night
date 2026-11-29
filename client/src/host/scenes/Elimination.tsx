import { motion } from 'framer-motion';
import { WantedFrame } from '../../portraits/WantedFrame';
import { narrationFor } from '../narration/narrationFor';
import { Narration } from '../Narration';
import { Courthouse } from '../art/Courthouse';
import { SKY } from '../art/palette';
import { ART_FOR_SCENE } from '../art/sceneArt';
import { Frame } from '../layers/Frame';
import type { SceneProps } from './types';

/** Announces the name only. The role is never shown on the TV. */
export function Elimination({ view }: SceneProps) {
  const id = view.elimination?.playerId ?? null;
  const eliminated = view.players.find((p) => p.id === id);
  const [headline, subline] = narrationFor({ id: 'elimination', step: 0 }, view);
  return (
    <Frame sky={SKY.gloaming} set={ART_FOR_SCENE.elimination} drift="push" scrim={0.6} art={<Courthouse />}>
      <motion.div className="absolute inset-0 bg-black" initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 1.2 }} />
      {id ? (
        <div className="flex items-center justify-center gap-[5vw]">
          <motion.div initial={{ opacity: 0, scale: 1.3, y: -30 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ delay: 0.9, duration: 0.5, ease: 'easeOut' }}>
            <WantedFrame id={eliminated?.portrait} name={eliminated?.name ?? ''} className="w-[19vw] text-[1.6vw]" />
          </motion.div>
          <div className="max-w-[50vw] text-left">
            <Narration lineKey={id ?? 'none'} text={headline ?? ''} className="tv-head" />
            <p className="tv-body mt-[2vw] italic text-cream/90 tv-glow">{subline}</p>
          </div>
        </div>
      ) : (
        <Narration lineKey="none" text={headline ?? ''} className="tv-head" />
      )}
    </Frame>
  );
}
