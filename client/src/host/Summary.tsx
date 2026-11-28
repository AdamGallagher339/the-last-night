import { getRole, type GamePublicView } from '@tln/shared';

/**
 * Final summary. Roles are only allowed once the game is over, so this refuses to render in any other phase,
 * even if a view somehow carried a summary.
 */
export function Summary({ view, onReturnToLobby }: { view: GamePublicView; onReturnToLobby: () => void }) {
  if (view.phase !== 'gameOver' || !view.summary) return null;
  return (
    <div data-testid="summary" className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-[2vw] bg-noir/90 px-[5vw]">
      <h2 className="tv-head tv-glow text-gold">THE FINAL ACCOUNT</h2>
      <ul className="grid w-[90vw] grid-cols-2 gap-[0.6vw]" style={{ gridTemplateColumns: view.summary.players.length > 10 ? 'repeat(3, 1fr)' : 'repeat(2, 1fr)' }}>
        {view.summary.players.map((p) => (
          <li
            key={p.id}
            data-testid={`summary-${p.id}`}
            className={`tv-small flex justify-between border px-[1.2vw] py-[0.5vw] ${p.team === 'mafia' ? 'border-blood/70 bg-burgundy/40' : 'border-gold/40 bg-charcoal/70'} ${p.alive ? '' : 'opacity-60'}`}
          >
            <span>
              {p.name}
              {!p.alive && ' †'}
            </span>
            <span className="text-gold">{getRole(p.role).name}</span>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={onReturnToLobby}
        className="border-2 border-gold bg-burgundy px-[4vw] py-[1.2vw] font-display text-[2.6vw] text-cream hover:bg-burgundy/80"
      >
        Return to lobby
      </button>
    </div>
  );
}
