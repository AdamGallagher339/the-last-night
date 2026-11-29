import type { PublicPlayer } from '@tln/shared';
import { PortraitThumb } from '../../portraits/PortraitThumb';

/** Who has voted so far (never for whom: the server keeps ballots hidden until the round closes). */
export function VotedList({ voted, players }: { voted: string[]; players: PublicPlayer[] }) {
  const living = players.filter((p) => p.alive);
  return (
    <div className="w-full text-center">
      <p className="text-ph-sm uppercase tracking-widest text-cream/60">
        Voted {voted.length} / {living.length}
      </p>
      <p data-testid="voted-list" className="text-ph-md text-cream/80">
        {voted.length
          ? voted.map((id) => {
              const p = players.find((q) => q.id === id);
              return (
                <span key={id} className="mx-1 inline-flex items-center gap-1 align-middle">
                  <PortraitThumb id={p?.portrait} className="h-6 w-5" />
                  {p?.name ?? '?'}
                </span>
              );
            })
          : 'No one yet'}
      </p>
    </div>
  );
}
