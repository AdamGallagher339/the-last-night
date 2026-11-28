import type { DoctorPrivate, PublicPlayer } from '@tln/shared';
import type { PlayerActions } from '../../hooks/usePlayerGame';
import { Countdown } from '../Countdown';
import { PlayerPicker } from '../PlayerPicker';

interface Props {
  doctor: DoctorPrivate;
  players: PublicPlayer[];
  selfId: string;
  endsAt: number | null;
  actions: PlayerActions;
}

/** Doctor: tap to protect (yourself included). The choice can be changed until the phase ends. */
export function DoctorPanel({ doctor, players, selfId, endsAt, actions }: Props) {
  const name = doctor.protectingId ? (players.find((p) => p.id === doctor.protectingId)?.name ?? 'someone') : null;
  return (
    <section data-testid="doctor-panel" className="flex w-full flex-1 flex-col gap-4">
      <header className="flex items-center justify-between">
        <h2 className="font-display text-ph-lg text-cream">The Doctor</h2>
        <Countdown endsAt={endsAt} className="text-ph-lg" />
      </header>
      <p className="text-ph-md italic text-cream/70">Who will you watch over tonight?</p>
      <PlayerPicker options={doctor.options} players={players} selfId={selfId} selectedId={doctor.protectingId} onSelect={actions.protect} />
      {name && (
        <p data-testid="protecting" className="border border-cream/40 bg-charcoal/80 p-3 text-center text-ph-md text-cream">
          You will watch over {name} tonight.
        </p>
      )}
    </section>
  );
}
