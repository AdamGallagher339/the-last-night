import type { HowToCard } from '@tln/shared';
import { CardGlyph } from './cardArt';

/** One Art Deco rules card, sized in vw for the TV: gold frame, inner hairline, glyph and short text. */
export function HowToCardView({ card, step, of, large = false }: { card: HowToCard; step: number; of: number; large?: boolean }) {
  return (
    <article
      data-testid="howto-card"
      data-card={card.id}
      className={`panel relative flex h-full items-center border-2 border-gold/70 ${large ? 'gap-[2.5vw] p-[3vw]' : 'gap-[1.2vw] p-[1vw]'}`}
    >
      <span aria-hidden className="pointer-events-none absolute inset-[0.35vw] border border-gold/30" />
      <span className={`shrink-0 text-gold ${large ? 'h-[9vw] w-[9vw]' : 'h-[5vw] w-[5vw]'}`}>
        <CardGlyph id={card.id.startsWith('role-') ? 'role' : card.id} />
      </span>
      <div className="min-w-0">
        <p className={`uppercase tracking-[0.25em] text-gold/70 ${large ? 'text-[1.4vw]' : 'text-[1vw]'}`}>
          How to play · {step} / {of}
        </p>
        <h3 className={`font-display leading-tight text-gold ${large ? 'text-[3.4vw]' : 'text-[1.9vw]'}`}>{card.title}</h3>
        <p className={`leading-snug text-cream/90 ${large ? 'text-[2.2vw]' : 'text-[1.5vw]'}`}>{card.text}</p>
      </div>
    </article>
  );
}
