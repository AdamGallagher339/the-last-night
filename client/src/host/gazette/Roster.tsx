import { useRef } from 'react';
import { getRole, type GameSummary } from '@tln/shared';
import { useAutoScroll } from './useAutoScroll';

/** "The Final Account": every player's role, in the paper's side column. */
export function Roster({ players }: { players: GameSummary['players'] }) {
  const list = useRef<HTMLUListElement>(null);
  useAutoScroll(list, [players.length]);
  return (
    <aside className="flex min-h-0 w-[30vw] flex-col text-[#1d1710]">
      <h3 className="border-b-[0.2vw] border-[#1d1710] pb-[0.4vw] text-center font-display text-[2.4vw]">The Final Account</h3>
      <ul ref={list} data-testid="summary-roster" className="min-h-0 flex-1 overflow-y-auto [scrollbar-width:none]">
        {players.map((p) => (
          <li
            key={p.id}
            data-testid={`summary-${p.id}`}
            className={`flex justify-between gap-[1vw] border-b border-[#1d1710]/25 py-[0.35vw] font-serif text-[1.8vw] ${p.alive ? '' : 'opacity-60'}`}
          >
            <span>
              {p.name}
              {!p.alive && ' †'}
            </span>
            <span className={`font-bold ${p.team === 'mafia' ? 'text-[#7a1414]' : p.team === 'neutral' ? 'italic' : ''}`}>{getRole(p.role).name}</span>
          </li>
        ))}
      </ul>
    </aside>
  );
}
