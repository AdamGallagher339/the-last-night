import { rankedRows, type Scoreboard } from '@tln/shared';
import type { Faces } from '../../portraits/faces';
import { PortraitThumb } from '../../portraits/PortraitThumb';

/** Compact standings for a phone in the lobby; your own line is marked. Nothing before the first game ends. */
export function PhoneScoreboard({ board, selfId, faces = {} }: { board: Scoreboard; selfId: string; faces?: Faces }) {
  if (board.games === 0) return null;
  const latest = board.highlights.at(-1);
  return (
    <section data-testid="phone-scoreboard" className="w-full text-left">
      <h2 className="mb-2 flex justify-between text-ph-md uppercase tracking-widest text-cream/60">
        <span>The Evening</span>
        <span>
          {board.games} {board.games === 1 ? 'game' : 'games'}
        </span>
      </h2>
      <ol className="flex flex-col gap-1">
        {rankedRows(board).map((r) => (
          <li key={r.id} data-testid="phone-score-row" className={`flex items-center gap-2 border-b border-gold/20 py-1 text-ph-md ${r.id === selfId ? 'text-gold' : ''}`}>
            <PortraitThumb id={faces[r.id]} className="h-8 w-[1.65rem]" />
            <span className="min-w-0 flex-1 truncate">
              {r.name}
              {r.id === selfId && <span className="ml-2 text-ph-sm">(you)</span>}
            </span>
            <span className="text-cream/60">
              {r.wins}/{r.games}
            </span>
            <span className="w-8 text-right font-bold">{r.points}</span>
          </li>
        ))}
      </ol>
      {latest && (
        <p className="mt-2 text-ph-sm italic text-cream/70">
          {latest.title}: {latest.name}. {latest.detail}
        </p>
      )}
    </section>
  );
}
