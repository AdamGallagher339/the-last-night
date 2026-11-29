import { getRole, type GamePublicView, type RoleId } from '@tln/shared';
import { PortraitThumb } from '../portraits/PortraitThumb';
import { GazetteRecap } from './GazetteRecap';

/** Winner, every role, and a wait for the host (the phone returns to the lobby on `game:closed`). */
export function GameOverScreen({ pub, selfId }: { pub: GamePublicView; selfId: string }) {
  const mafiaWon = pub.winner === 'mafia';
  const jesterWon = pub.winner === 'jester';
  return (
    <div data-testid="game-over" className="tln-fadein flex flex-1 flex-col items-center gap-6 py-4 text-center">
      <p className="text-ph-md uppercase tracking-widest text-gold">The Last Night is over</p>
      <h2 data-testid="winner" className={`font-display text-ph-xl ${mafiaWon ? 'text-[#e0584f]' : 'text-gold'}`}>
        {jesterWon ? 'The Jester wins' : mafiaWon ? 'The Mafia wins' : 'The Town wins'}
      </h2>
      {pub.summary && <GazetteRecap summary={pub.summary} winner={pub.winner} />}
      <ul data-testid="summary" className="flex w-full flex-col gap-1 text-left">
        {pub.summary?.players.map((p) => (
          <li key={p.id} className={`flex justify-between gap-3 border-b border-gold/20 py-2 text-ph-md ${p.alive ? '' : 'opacity-60'}`}>
            <span className="flex min-w-0 items-center gap-2">
              <PortraitThumb id={pub.players.find((q) => q.id === p.id)?.portrait} dead={!p.alive} className="h-8 w-[1.65rem]" />
              <span className="truncate">
                {p.name}
                {p.id === selfId && <span className="ml-2 text-ph-sm text-gold">(you)</span>}
              </span>
            </span>
            <span className={p.team === 'mafia' ? 'text-[#e0584f]' : p.team === 'neutral' ? 'text-gold' : 'text-cream'}>{getRole(p.role as RoleId).name}</span>
          </li>
        ))}
      </ul>
      <p className="italic text-cream/70">Waiting for the host to start a new game…</p>
    </div>
  );
}
