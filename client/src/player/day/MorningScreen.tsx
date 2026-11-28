import type { MorningOutcome, PublicPlayer } from '@tln/shared';
import { Countdown } from '../Countdown';

export function morningText(morning: MorningOutcome | null, players: PublicPlayer[]): string {
  if (!morning) return 'The sun rises over Blackwood.';
  if (morning.kind === 'killed') return `${players.find((p) => p.id === morning.playerId)?.name ?? 'Someone'} was found dead.`;
  if (morning.kind === 'saved') return 'A shot rang out in the night, yet everyone woke up alive.';
  return 'The night passed quietly. Everyone is alive.';
}

export function MorningScreen({ morning, players, endsAt }: { morning: MorningOutcome | null; players: PublicPlayer[]; endsAt: number | null }) {
  return (
    <div data-testid="morning" className="tln-fadein flex flex-1 flex-col items-center justify-center gap-6 text-center">
      <p className="text-ph-md uppercase tracking-widest text-gold">Morning</p>
      <p className="font-display text-ph-lg text-cream">{morningText(morning, players)}</p>
      <Countdown endsAt={endsAt} className="text-ph-lg" />
    </div>
  );
}
