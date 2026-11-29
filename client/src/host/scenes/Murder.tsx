import { motion } from 'framer-motion';
import { DeathCinematic } from '../DeathCinematic';
import { narrationFor } from '../narration/narrationFor';
import { Narration } from '../Narration';
import { SKY } from '../art/palette';
import { ART_FOR_SCENE } from '../art/sceneArt';
import { StreetSet } from '../art/StreetSet';
import { Frame } from '../layers/Frame';
import type { SceneProps } from './types';

/** Newspaper-style card: the headline everyone reads. */
function Paper({ kicker, headline }: { kicker: string; headline: string }) {
  return (
    <motion.div
      className="max-w-[84vw] border-y-[0.4vw] border-double border-noir/80 bg-cream px-[4vw] py-[3vw] text-noir shadow-2xl"
      initial={{ opacity: 0, rotate: -3, scale: 0.9 }}
      animate={{ opacity: 1, rotate: -1.2, scale: 1 }}
      transition={{ duration: 0.8 }}
    >
      <p className="tv-small font-serif uppercase tracking-[0.3em] opacity-70">The Blackwood Gazette</p>
      <p className="tv-body mt-[1vw] font-semibold">{kicker}</p>
      <p className="tv-head mt-[1vw]">{headline}</p>
    </motion.div>
  );
}

/** The morning after: the death cinematic, then the headline; or the saved/quiet variants. */
export function Murder({ view, step }: SceneProps) {
  const morning = view.morning;
  if (morning?.kind === 'killed' && step === 0) return <DeathCinematic />;

  const lines = narrationFor({ id: 'murder', step }, view);
  return (
    <Frame sky={SKY.mist} set={ART_FOR_SCENE.murder} scrim={0.6} art={<StreetSet tone="mist" moon={false} props={false} />}>
      {morning?.kind === 'killed' && <Paper kicker={lines[0] ?? ''} headline={lines[1] ?? ''} />}
      {morning?.kind === 'saved' && (
        <div className="flex flex-col gap-[2vw]">
          <Narration lineKey="saved-1" text={lines[0] ?? ''} className="tv-head" />
          <motion.p className="tv-head tv-glow text-gold" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.6, duration: 1 }}>
            {lines[1] ?? ''}
          </motion.p>
        </div>
      )}
      {(!morning || morning.kind === 'quiet') && <Narration lineKey="quiet" text={lines[0] ?? ''} className="tv-head" />}
    </Frame>
  );
}
