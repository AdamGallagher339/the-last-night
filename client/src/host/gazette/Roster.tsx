import { useRef } from 'react';
import { getRole, type GameSummary } from '@tln/shared';
import { PortraitThumb } from '../../portraits/PortraitThumb';
import type { Faces } from '../../portraits/faces';
import { useAutoScroll } from './useAutoScroll';

/** "The Final Account": every player's role, in the paper's side column. */
export function Roster({ players, faces = {} }: { players: GameSummary['players']; faces?: Faces }) {
  const list = useRef<HTMLUListElement>(null);
  useAutoScroll(list, [players.length]);
  return (
    <aside className="flex min-h-0 flex-1 flex-col text-[#1d1710]">
      <h3 className="border-b-[0.2vw] border-[#1d1710] pb-[0.4vw] text-center font-display text-[2.4vw]">The Final Account</h3>
      <ul ref={list} data-testid="summary-roster" className="min-h-0 flex-1 overflow-y-auto [scrollbar-width:none]">
        {players.map((p) => (
          <li
            key={p.id}
            data-testid={`summary-${p.id}`}
            className={`flex justify-between gap-[1vw] border-b border-[#1d1710]/25 py-[0.35vw] font-serif text-[1.8vw] ${p.alive ? '' : 'opacity-60'}`}
          >
            <span className="flex items-center gap-[0.8vw]">
              <PortraitThumb id={faces[p.id]} dead={!p.alive} className="h-[2.7vw] w-[2.2vw]" />
              <span>
                {p.name}
                {!p.alive && ' †'}
              </span>
            </span>
            <span className={`font-bold ${p.team === 'mafia' ? 'text-[#7a1414]' : p.team === 'neutral' ? 'italic' : ''}`}>{getRole(p.role).name}</span>
          </li>
        ))}
      </ul>
    </aside>
  );
}
