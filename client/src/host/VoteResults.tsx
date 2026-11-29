import { motion } from 'framer-motion';
import type { GamePublicView, VoteRound } from '@tln/shared';
import { PortraitThumb } from '../portraits/PortraitThumb';

type Names = (id: string | null) => string;

/** The dramatic reveal of a closed round: each voter → target, then the tally bars, then a tie notice. */
/** Crowded rounds (many voters or many names in the tally) switch to a compact size so nothing leaves the frame. */
export const isDense = (round: VoteRound): boolean => round.votes.length > 9 || round.tally.length > 5;

export function VoteResults({ view, round }: { view: GamePublicView; round: VoteRound }) {
  const name: Names = (id) => view.players.find((p) => p.id === id)?.name ?? 'Unknown';
  const stagger = Math.min(0.3, 3 / Math.max(1, round.votes.length));
  const top = Math.max(1, ...round.tally.map((t) => t.count));
  const dense = isDense(round);
  const face = (id: string) => <PortraitThumb id={view.players.find((p) => p.id === id)?.portrait} className={`mx-[0.4vw] inline-block align-middle ${dense ? 'h-[2.2vw] w-[1.8vw]' : 'h-[3.2vw] w-[2.7vw]'}`} />;
  const text = dense ? 'text-[1.9vw] leading-tight' : 'tv-body';
  return (
    <div className={`grid w-[90vw] gap-[3vw] text-left ${dense ? 'grid-cols-[1.7fr_1fr]' : 'grid-cols-[1.2fr_1fr]'}`} data-dense={dense}>
      <ul className="grid content-start gap-[0.4vw]" style={{ gridTemplateColumns: round.votes.length > 9 ? '1fr 1fr' : '1fr' }}>
        {round.votes.map((v, i) => (
          <motion.li
            key={v.voterId}
            data-testid={`vote-line-${v.voterId}`}
            className={`${text} whitespace-nowrap text-cream`}
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * stagger, duration: 0.5 }}
          >
            {v.votedFor === null ? (
              <span className="text-cream/50">{face(v.voterId)}{name(v.voterId)} abstained</span>
            ) : (
              <>
                {face(v.voterId)}{name(v.voterId)} <span className="text-gold">→</span> {face(v.votedFor)}<strong className="font-semibold">{name(v.votedFor)}</strong>
                {v.weight && v.weight > 1 && <span data-testid="vote-weight" className="ml-[0.6vw] text-gold">×{v.weight}</span>}
              </>
            )}
          </motion.li>
        ))}
      </ul>
      <div className="flex flex-col gap-[1vw]">
        <div className={`grid gap-x-[1.5vw] ${dense ? 'gap-y-[0.5vw]' : 'gap-y-[1vw]'}`} style={{ gridTemplateColumns: round.tally.length > 8 ? '1fr 1fr' : '1fr' }}>
          {round.tally.map((t, i) => (
            <div key={t.playerId} data-testid={`tally-${t.playerId}`} className={text}>
              <div className="flex justify-between gap-[1vw]">
                <span className="truncate">{face(t.playerId)}{name(t.playerId)}</span>
                <span className="font-display text-gold">{t.count}</span>
              </div>
              <motion.div
                className={`bg-burgundy ${dense ? 'h-[0.6vw]' : 'h-[1.2vw]'}`}
                initial={{ width: 0 }}
                animate={{ width: `${(t.count / top) * 100}%` }}
                transition={{ delay: round.votes.length * stagger + i * 0.2, duration: 0.8 }}
              />
            </div>
          ))}
        </div>
        {round.outcome.kind === 'runoff' && (
          <p data-testid="runoff-notice" className={`${dense ? 'text-[2.1vw] leading-tight' : 'tv-body'} tv-red mt-[1vw] font-semibold`}>
            A TIE! RUNOFF BETWEEN {round.outcome.candidates.map((id) => name(id).toUpperCase()).join(' AND ')}.
          </p>
        )}
        {round.outcome.kind === 'none' && <p className={`${text} italic text-cream/70`}>The town could not decide.</p>}
      </div>
    </div>
  );
}
