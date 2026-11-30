import { motion } from 'framer-motion';
import type { LobbyPublicView, PlayerSelfView, PortraitId } from '@tln/shared';
import { facesOf } from '../../portraits/faces';
import { Portrait } from '../../portraits/Portrait';
import { PortraitPicker } from '../../portraits/PortraitPicker';
import { HowToLink } from '../howto/HowToLink';
import { PhoneScoreboard } from './PhoneScoreboard';

interface Props {
  self: PlayerSelfView;
  view: LobbyPublicView | null;
  connected: boolean;
  onPortrait: (id: PortraitId) => void;
}

export function PlayerLobby({ self, view, connected, onPortrait }: Props) {
  const mine = view?.players.find((p) => p.id === self.playerId);
  const others = view?.players.filter((p) => p.id !== self.playerId) ?? [];
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-6">
      <div className="panel flex w-full items-center gap-4 p-6">
        <span data-testid="self-portrait" className="block h-24 w-20 shrink-0 overflow-hidden border-2 border-gold/60">
          <Portrait id={mine?.portrait} className="h-full w-full" />
        </span>
        <div className="min-w-0 text-left">
          <p className="text-ph-md text-cream/60">You are</p>
          <p className="truncate font-display text-ph-xl text-gold" data-testid="self-name">
            {self.name}
          </p>
          <p className={`mt-1 text-ph-md ${connected ? 'text-cream/70' : 'text-blood'}`} data-testid="self-status">
            {connected ? 'Present and accounted for' : 'Reconnecting…'}
          </p>
        </div>
      </div>

      {view && !view.locked && (
        <section className="w-full text-left">
          <h2 className="mb-2 text-ph-md uppercase tracking-widest text-cream/60">Your look</h2>
          <PortraitPicker value={mine?.portrait} taken={others.map((p) => p.portrait)} onChange={onPortrait} />
        </section>
      )}

      <p className="text-ph-md italic text-cream/80" data-testid="waiting">
        {view?.locked ? 'The doors are closed. The night begins…' : 'The host will begin when everyone has arrived.'}
      </p>

      {view && <HowToLink settings={view.settings} difficulty={view.difficulty} />}

      {view && <PhoneScoreboard board={view.scoreboard} selfId={self.playerId} faces={facesOf(view.players)} />}

      <section className="w-full text-left">
        <h2 className="mb-2 text-ph-md uppercase tracking-widest text-cream/60">
          Guests{view ? ` (${view.count} / ${view.max})` : ''}
        </h2>
        <ul className="flex flex-col gap-1" data-testid="others">
          {others.map((p) => (
            <motion.li
              key={p.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: p.connected ? 1 : 0.45, y: 0 }}
              className="flex items-center gap-3 border-b border-gold/20 py-1 font-display text-ph-md"
            >
              <span className="h-10 w-8 shrink-0 overflow-hidden border border-gold/40">
                <Portrait id={p.portrait} className="h-full w-full" />
              </span>
              <span className={`h-2 w-2 shrink-0 rounded-full ${p.connected ? 'bg-gold' : 'bg-blood'}`} />
              <span className="truncate">{p.name}</span>
            </motion.li>
          ))}
          {others.length === 0 && <li className="italic text-cream/50">No one else yet…</li>}
        </ul>
      </section>
    </div>
  );
}
