import type { PublicPlayer } from '@tln/shared';

/** A name on the TV. Dead players are greyed with a small cross; no role information exists here. */
export function PlayerChip({ player, mark }: { player: PublicPlayer; mark?: string }) {
  return (
    <li
      data-testid={`player-${player.id}`}
      data-alive={player.alive}
      className={`tv-small flex items-center gap-[1vw] border px-[1.4vw] py-[0.6vw] ${
        player.alive ? 'border-gold/50 bg-charcoal/70 text-cream' : 'border-cream/10 bg-noir/60 text-cream/35 line-through decoration-cream/30'
      }`}
    >
      <span>{player.name}</span>
      {!player.alive && (
        <span aria-label="deceased" className="no-underline">
          †
        </span>
      )}
      {mark && <span className="text-gold">{mark}</span>}
    </li>
  );
}
