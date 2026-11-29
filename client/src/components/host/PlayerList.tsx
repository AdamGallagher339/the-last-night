import { AnimatePresence, motion } from 'framer-motion';
import type { LobbyPlayerView } from '@tln/shared';
import { PortraitThumb } from '../../portraits/PortraitThumb';

interface Props {
  players: LobbyPlayerView[];
  onRemove: (id: string) => void;
  canRemove: boolean;
}

/** Names glide in as players arrive (2.4vw: readable across a room). A disconnected name is dimmed and offers removal. */
export function PlayerList({ players, onRemove, canRemove }: Props) {
  if (players.length === 0) {
    return <p className="text-[2.4vw] italic text-cream/60">Waiting for the first guest to arrive…</p>;
  }
  return (
    <ul className="grid min-h-0 grid-cols-2 content-start gap-x-[2.5vw] gap-y-[0.25vw]" data-testid="player-list">
      <AnimatePresence initial={false}>
        {players.map((p) => (
          <motion.li
            key={p.id}
            layout
            initial={{ opacity: 0, x: -40, filter: 'blur(8px)' }}
            animate={{ opacity: p.connected ? 1 : 0.45, x: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, x: 40 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="flex items-center gap-[1vw] border-b border-gold/30 pb-[0.1vw] font-display text-[2.4vw] leading-none"
            data-testid="player"
            data-connected={p.connected}
          >
            <span
              className={`inline-block h-[0.9vw] w-[0.9vw] shrink-0 rounded-full ${p.connected ? 'bg-gold' : 'bg-blood'}`}
              title={p.connected ? 'Here' : 'Disconnected'}
            />
            <PortraitThumb id={p.portrait} className="h-[3.4vw] w-[2.8vw]" />
            <span className="truncate">{p.name}</span>
            {!p.connected && (
              <>
                {canRemove && (
                  <button
                    type="button"
                    onClick={() => onRemove(p.id)}
                    className="ml-auto shrink-0 border border-blood px-[0.6vw] font-serif text-[1.3vw] text-cream/80 hover:bg-blood/40"
                    aria-label={`Remove ${p.name}`}
                  >
                    Remove
                  </button>
                )}
              </>
            )}
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}
