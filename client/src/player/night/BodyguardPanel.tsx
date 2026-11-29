import type { BodyguardPrivate, PublicPlayer } from '@tln/shared';
import type { PlayerActions } from '../../hooks/usePlayerGame';
import { Countdown } from '../Countdown';
import { PlayerPicker } from '../PlayerPicker';

interface Props {
  bodyguard: BodyguardPrivate;
  players: PublicPlayer[];
  selfId: string;
  endsAt: number | null;
  actions: PlayerActions;
}

/** Bodyguard: tap to guard one other player. The choice can be changed until the phase ends. */
export function BodyguardPanel({ bodyguard, players, selfId, endsAt, actions }: Props) {
  const name = bodyguard.guardingId ? (players.find((p) => p.id === bodyguard.guardingId)?.name ?? 'someone') : null;
  return (
    <section data-testid="bodyguard-panel" className="flex w-full flex-1 flex-col gap-4">
      <header className="flex items-center justify-between">
        <h2 className="font-display text-ph-lg text-cream">The Bodyguard</h2>
        <Countdown endsAt={endsAt} className="text-ph-lg" />
      </header>
      <p className="text-ph-md italic text-cream/70">Whom will you stand in front of tonight? If the Mafia strike them, you fall instead.</p>
      <PlayerPicker options={bodyguard.options} players={players} selfId={selfId} selectedId={bodyguard.guardingId} onSelect={actions.guard} />
      {name && (
        <p data-testid="guarding" className="border border-cream/40 bg-charcoal/80 p-3 text-center text-ph-md text-cream">
          You will guard {name} tonight.
        </p>
      )}
    </section>
  );
}
