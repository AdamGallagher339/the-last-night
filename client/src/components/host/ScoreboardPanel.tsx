import { rankedRows, type Scoreboard } from '@tln/shared';
import type { Faces } from '../../portraits/faces';
import { PortraitThumb } from '../../portraits/PortraitThumb';

/** The evening's standings for the TV: ranked players and the latest game's superlative. Nothing before the first game ends. */
export function ScoreboardPanel({ board, dark = true, faces = {} }: { board: Scoreboard; dark?: boolean; faces?: Faces }) {
  if (board.games === 0) return null;
  const rows = rankedRows(board).slice(0, 8);
  const latest = board.highlights.at(-1);
  const ink = dark ? 'text-cream' : 'text-[#1d1710]';
  const rule = dark ? 'border-gold/40' : 'border-[#1d1710]/30';
  return (
    <section data-testid="scoreboard" className={`flex min-h-0 flex-col ${ink}`}>
      <h3 className={`flex items-baseline justify-between border-b-2 pb-[0.3vw] font-display text-[2vw] ${rule} ${dark ? 'text-gold' : ''}`}>
        <span>The Evening</span>
        <span data-testid="score-games" className="text-[1.5vw]">
          {board.games} {board.games === 1 ? 'game' : 'games'}
        </span>
      </h3>
      <ol className="min-h-0 overflow-hidden">
        {rows.map((r, i) => (
          <li key={r.id} data-testid="score-row" data-name={r.name} className={`flex items-baseline gap-[0.8vw] border-b py-[0.2vw] text-[1.7vw] ${rule}`}>
            <span className="w-[2vw] opacity-60">{i + 1}</span>
            <PortraitThumb id={faces[r.id]} className="h-[2.4vw] w-[2vw] self-center" />
            <span className="min-w-0 flex-1 truncate">{r.name}</span>
            <span className="opacity-70">
              {r.wins}/{r.games} won
            </span>
            <span className="w-[4vw] text-right font-bold">{r.points}</span>
          </li>
        ))}
      </ol>
      {latest && (
        <p data-testid="score-highlight" className="mt-[0.5vw] text-[1.5vw] italic leading-tight">
          <span className="font-display not-italic">{latest.title}:</span> {latest.name}. {latest.detail}
        </p>
      )}
    </section>
  );
}
