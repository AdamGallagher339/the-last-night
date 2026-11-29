import { Countdown } from '../Countdown';

/**
 * Owner request (decision #85): phones never say what happened in the night. The TV announces it to the room;
 * every phone shows the same neutral morning screen, so nobody can read the news early or off a neighbour's phone.
 */
export function MorningScreen({ endsAt }: { endsAt: number | null }) {
  return (
    <div data-testid="morning" className="tln-fadein flex flex-1 flex-col items-center justify-center gap-6 text-center">
      <p className="text-ph-md uppercase tracking-widest text-gold">Morning</p>
      <p className="font-display text-ph-lg text-cream">The sun rises over Blackwood.</p>
      <p className="text-ph-md italic text-cream/70">Look to the screen for the news.</p>
      <Countdown endsAt={endsAt} className="text-ph-lg" />
    </div>
  );
}
