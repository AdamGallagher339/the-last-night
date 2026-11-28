import { AnimatePresence, motion } from 'framer-motion';
import type { LobbyPlayerView } from '@tln/shared';

interface Props {
  players: LobbyPlayerView[];
  onRemove: (id: string) => void;
  canRemove: boolean;
}

/** Names glide in as players arrive. A disconnected name is dimmed and offers removal. */
export function PlayerList({ players, onRemove, canRemove }: Props) {
  if (players.length === 0) {
    return <p className="text-tv-sm italic text-cream/50">Waiting for the first guest to arrive…</p>;
  }
  return (
    <ul className="grid grid-cols-2 gap-x-10 gap-y-3" data-testid="player-list">
      <AnimatePresence initial={false}>
        {players.map((p) => (
          <motion.li
            key={p.id}
            layout
            initial={{ opacity: 0, x: -40, filter: 'blur(8px)' }}
            animate={{ opacity: p.connected ? 1 : 0.45, x: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, x: 40 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="flex items-center gap-4 border-b border-gold/30 pb-2 font-display text-tv-sm"
            data-testid="player"
            data-connected={p.connected}
          >
            <span
              className={`inline-block h-3 w-3 shrink-0 rounded-full ${p.connected ? 'bg-gold' : 'bg-blood'}`}
              title={p.connected ? 'Here' : 'Disconnected'}
            />
            <span className="truncate">{p.name}</span>
            {!p.connected && (
              <>
                <span className="font-serif text-ph-md italic text-blood">away</span>
                {canRemove && (
                  <button
                    type="button"
                    onClick={() => onRemove(p.id)}
                    className="ml-auto border border-blood px-3 font-serif text-ph-md text-cream/80 hover:bg-blood/40"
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
