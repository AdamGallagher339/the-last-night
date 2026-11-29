import { useMemo, useRef } from 'react';
import { buildGazette, type GameSummary, type Winner } from '@tln/shared';
import { useAutoScroll } from './useAutoScroll';

const INK = 'text-[#1d1710]';

/** The TV newspaper: masthead, date line, headline, then one item per night and day (drifts slowly when long). */
export function Gazette({ summary, winner }: { summary: GameSummary; winner: Winner | null }) {
  const gazette = useMemo(() => buildGazette(summary, winner), [summary, winner]);
  const list = useRef<HTMLOListElement>(null);
  useAutoScroll(list, [gazette.items.length]);
  return (
    <section data-testid="gazette" className={`flex min-h-0 flex-1 flex-col ${INK}`}>
      <header className="border-b-[0.3vw] border-double border-[#1d1710] pb-[0.6vw] text-center">
        <h2 data-testid="gazette-masthead" className="font-display text-[5vw] leading-none">
          {gazette.masthead}
        </h2>
        <p className="mt-[0.5vw] flex justify-between border-y border-[#1d1710]/60 px-[1vw] font-serif text-[1.5vw] uppercase tracking-[0.3em]">
          <span>Blackwood</span>
          <span data-testid="gazette-dateline">{gazette.dateLine}</span>
          <span>One Penny</span>
        </p>
      </header>
      <h3 data-testid="gazette-headline" className="py-[0.8vw] text-center font-display text-[4.2vw] leading-[1.05]">
        {gazette.headline}
      </h3>
      <ol ref={list} data-testid="gazette-items" className="min-h-0 flex-1 overflow-y-auto border-t border-[#1d1710]/60 pr-[1vw] [columns:1] [scrollbar-width:none]">
        {gazette.items.length === 0 && <li className="py-[1vw] font-serif text-[2vw] italic">Nothing of note was printed.</li>}
        {gazette.items.map((item) => (
          <li key={item.id} data-testid="gazette-item" data-kind={item.kind} className="border-b border-[#1d1710]/25 py-[0.7vw] font-serif text-[2vw] leading-[1.25]">
            <span className="mr-[0.8vw] font-display text-[1.7vw] uppercase tracking-wider text-[#7a1414]">{item.label}</span>
            {item.text}
          </li>
        ))}
      </ol>
    </section>
  );
}
