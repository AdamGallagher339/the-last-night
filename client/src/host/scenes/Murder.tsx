import { motion } from 'framer-motion';
import { DeathCinematic } from '../DeathCinematic';
import { Narration } from '../Narration';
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

  const name = morning?.kind === 'killed' ? (view.players.find((p) => p.id === morning.playerId)?.name ?? 'Someone') : '';
  return (
    <Frame sky="radial-gradient(ellipse at center, #2a1d14, #050404 75%)">
      {morning?.kind === 'killed' && <Paper kicker="THE TOWN HAS AWAKENED TO TERRIBLE NEWS." headline={`${name.toUpperCase()} WAS FOUND DEAD THIS MORNING.`} />}
      {morning?.kind === 'saved' && (
        <div className="flex flex-col gap-[2vw]">
          <Narration lineKey="saved-1" text="LAST NIGHT, SOMEONE WAS TARGETED..." className="tv-head" />
          <motion.p className="tv-head tv-glow text-gold" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.6, duration: 1 }}>
            ...BUT THE TOWN HAS BEEN SPARED.
          </motion.p>
        </div>
      )}
      {(!morning || morning.kind === 'quiet') && <Narration lineKey="quiet" text="The night passed in unusual silence." className="tv-head" />}
    </Frame>
  );
}
