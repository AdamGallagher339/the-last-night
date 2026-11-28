import { Countdown } from '../Countdown';

/** Living players talk; a dead player only watches (`spectator`), with the same timer. */
export function DiscussionScreen({ endsAt, spectator = false }: { endsAt: number | null; spectator?: boolean }) {
  return (
    <div data-testid="discussion" className="tln-fadein flex flex-1 flex-col items-center justify-center gap-6 text-center">
      <p className="font-display text-ph-lg text-cream">{spectator ? 'You watch from the shadows…' : 'Talk it over. Voting begins soon.'}</p>
      <Countdown endsAt={endsAt} className="text-ph-xl" />
    </div>
  );
}
