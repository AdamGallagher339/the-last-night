import { motion } from 'framer-motion';
import { narrationFor } from '../narration/narrationFor';
import { Narration } from '../Narration';
import { Frame } from '../layers/Frame';
import type { SceneProps } from './types';

/** Announces the name only. The role is never shown on the TV. */
export function Elimination({ view }: SceneProps) {
  const id = view.elimination?.playerId ?? null;
  const [headline, subline] = narrationFor({ id: 'elimination', step: 0 }, view);
  return (
    <Frame sky="radial-gradient(circle at 50% 45%, #2a0f12, #030303 70%)">
      <motion.div className="absolute inset-0 bg-black" initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 1.2 }} />
      {id ? (
        <>
          <Narration lineKey={id ?? 'none'} text={headline ?? ''} className="tv-head" />
          <p className="tv-body mt-[2vw] italic text-cream/60">{subline}</p>
        </>
      ) : (
        <Narration lineKey="none" text={headline ?? ''} className="tv-head" />
      )}
    </Frame>
  );
}
