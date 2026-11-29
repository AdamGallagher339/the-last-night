import { useEffect } from 'react';
import { buildHowTo, roleGlossary, type Difficulty, type GameSettings } from '@tln/shared';

/** Scrollable rules for this room: the same cards as the TV, then a glossary of the roles in play (never who has them). */
export function HowToSheet({ settings, difficulty, onClose }: { settings: GameSettings; difficulty: Difficulty; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const cards = buildHowTo(settings, difficulty);
  return (
    <div role="dialog" aria-modal="true" aria-label="How to play" data-testid="howto-sheet" className="fixed inset-0 z-50 overflow-y-auto bg-noir/95 px-4 py-6 text-left">
      <div className="mx-auto flex w-full max-w-sm flex-col gap-4">
        <h2 className="font-display text-ph-xl text-gold">How to play</h2>
        <ol className="flex flex-col gap-3">
          {cards.map((c, i) => (
            <li key={c.id} className="panel p-4">
              <p className="text-ph-sm uppercase tracking-widest text-gold/70">{i + 1}</p>
              <h3 className="font-display text-ph-md text-gold">{c.title}</h3>
              <p className="text-ph-md text-cream/90">{c.text}</p>
            </li>
          ))}
        </ol>
        <h3 className="mt-2 font-display text-ph-lg text-gold">The roles tonight</h3>
        <ul className="flex flex-col gap-3">
          {roleGlossary(settings).map((r) => (
            <li key={r.id} className="border-l-2 border-gold/50 pl-3">
              <p data-testid="glossary-role" className="font-display text-ph-md text-gold">
                {r.name}
              </p>
              <p className="text-ph-sm text-cream/80">{r.objective}</p>
              <p className="text-ph-sm text-cream/80">{r.ability}</p>
            </li>
          ))}
        </ul>
        <button type="button" data-testid="howto-close" onClick={onClose} className="sticky bottom-0 min-h-[48px] border-2 border-gold bg-burgundy px-6 font-display text-ph-md text-cream">
          Close
        </button>
      </div>
    </div>
  );
}
