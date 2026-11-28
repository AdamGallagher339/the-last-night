import { motion } from 'framer-motion';
import type { GamePublicView, VoteRound } from '@tln/shared';

type Names = (id: string | null) => string;

/** The dramatic reveal of a closed round: each voter → target, then the tally bars, then a tie notice. */
export function VoteResults({ view, round }: { view: GamePublicView; round: VoteRound }) {
  const name: Names = (id) => view.players.find((p) => p.id === id)?.name ?? 'Unknown';
  const stagger = Math.min(0.3, 3 / Math.max(1, round.votes.length));
  const top = Math.max(1, ...round.tally.map((t) => t.count));
  return (
    <div className="grid w-[88vw] grid-cols-[1.2fr_1fr] gap-[3vw] text-left">
      <ul className="grid grid-cols-1 content-start gap-[0.4vw]" style={{ gridTemplateColumns: round.votes.length > 9 ? '1fr 1fr' : '1fr' }}>
        {round.votes.map((v, i) => (
          <motion.li
            key={v.voterId}
            data-testid={`vote-line-${v.voterId}`}
            className="tv-small text-cream"
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * stagger, duration: 0.5 }}
          >
            {v.votedFor === null ? (
              <span className="text-cream/50">{name(v.voterId)} abstained</span>
            ) : (
              <>
                {name(v.voterId)} <span className="text-gold">→</span> <strong className="font-semibold">{name(v.votedFor)}</strong>
              </>
            )}
          </motion.li>
        ))}
      </ul>
      <div className="flex flex-col gap-[1vw]">
        {round.tally.map((t, i) => (
          <div key={t.playerId} data-testid={`tally-${t.playerId}`} className="tv-small">
            <div className="flex justify-between">
              <span>{name(t.playerId)}</span>
              <span className="font-display text-gold">{t.count}</span>
            </div>
            <motion.div
              className="h-[1.2vw] bg-burgundy"
              initial={{ width: 0 }}
              animate={{ width: `${(t.count / top) * 100}%` }}
              transition={{ delay: round.votes.length * stagger + i * 0.2, duration: 0.8 }}
            />
          </div>
        ))}
        {round.outcome.kind === 'runoff' && (
          <p data-testid="runoff-notice" className="tv-body tv-red mt-[1vw] font-semibold">
            A TIE! RUNOFF BETWEEN {round.outcome.candidates.map((id) => name(id).toUpperCase()).join(' AND ')}.
          </p>
        )}
        {round.outcome.kind === 'none' && <p className="tv-small italic text-cream/70">The town could not decide.</p>}
      </div>
    </div>
  );
}
