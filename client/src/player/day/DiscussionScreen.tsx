import { Countdown } from '../Countdown';

export function DiscussionScreen({ endsAt }: { endsAt: number | null }) {
  return (
    <div data-testid="discussion" className="tln-fadein flex flex-1 flex-col items-center justify-center gap-6 text-center">
      <p className="font-display text-ph-lg text-cream">Talk it over. Voting begins soon.</p>
      <Countdown endsAt={endsAt} className="text-ph-xl" />
    </div>
  );
}
