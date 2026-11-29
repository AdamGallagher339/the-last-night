import { useMemo } from 'react';
import { buildGazette, type GameSummary, type Winner } from '@tln/shared';

/** Compact phone version of the TV Gazette: same text (one builder), in a scrollable column. */
export function GazetteRecap({ summary, winner }: { summary: GameSummary; winner: Winner | null }) {
  const gazette = useMemo(() => buildGazette(summary, winner), [summary, winner]);
  return (
    <section data-testid="gazette" className="w-full border border-gold/40 bg-[#e4d7b8] p-3 text-left text-[#1d1710]">
      <h3 className="text-center font-display text-ph-lg leading-none">{gazette.masthead}</h3>
      <p className="mt-1 border-y border-[#1d1710]/60 text-center font-serif text-ph-sm uppercase tracking-[0.25em]">{gazette.dateLine}</p>
      <p data-testid="gazette-headline" className="py-2 text-center font-display text-ph-md leading-tight">
        {gazette.headline}
      </p>
      <ol data-testid="gazette-items" className="max-h-[45vh] overflow-y-auto border-t border-[#1d1710]/40 pr-1">
        {gazette.items.length === 0 && <li className="py-2 font-serif text-ph-sm italic">Nothing of note was printed.</li>}
        {gazette.items.map((item) => (
          <li key={item.id} data-testid="gazette-item" data-kind={item.kind} className="border-b border-[#1d1710]/20 py-2 font-serif text-ph-sm">
            <span className="mr-2 font-display uppercase tracking-wider text-[#7a1414]">{item.label}</span>
            {item.text}
          </li>
        ))}
      </ol>
    </section>
  );
}
