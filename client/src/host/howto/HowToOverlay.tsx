import { useEffect, useState } from 'react';
import type { HowToCard } from '@tln/shared';
import { HowToCardView } from './HowToCardView';

/** Full-screen rules on demand: arrows or buttons page through, Esc or a click on the backdrop closes. */
export function HowToOverlay({ cards, onClose }: { cards: HowToCard[]; onClose: () => void }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopImmediatePropagation(); // the admin menu also listens for Esc
        onClose();
      } else if (e.key === 'ArrowRight') setI((n) => Math.min(cards.length - 1, n + 1));
      else if (e.key === 'ArrowLeft') setI((n) => Math.max(0, n - 1));
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [cards.length, onClose]);
  const card = cards[Math.min(i, cards.length - 1)]!;
  const nav = 'border-2 border-gold/60 px-[1.6vw] py-[0.5vw] font-display text-[2vw] text-gold enabled:hover:bg-gold/20 disabled:opacity-30';
  return (
    <div data-testid="howto-overlay" className="fixed inset-0 z-40 flex items-center justify-center bg-noir/90 p-[4vw]" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="How to play" className="flex w-full max-w-[80vw] flex-col gap-[1.5vw]" onClick={(e) => e.stopPropagation()}>
        <div className="h-[24vw]">
          <HowToCardView card={card} step={i + 1} of={cards.length} large />
        </div>
        <div className="flex items-center justify-between">
          <button type="button" className={nav} disabled={i === 0} onClick={() => setI(i - 1)}>
            ← Back
          </button>
          <p className="text-[1.5vw] italic text-cream/60">Esc or click outside to close</p>
          <button type="button" className={nav} disabled={i >= cards.length - 1} onClick={() => setI(i + 1)}>
            Next →
          </button>
        </div>
      </div>
    </div>
  );
}
