import type { GhostPrivate, PublicPlayer } from '@tln/shared';

type Tonight = NonNullable<GhostPrivate['tonight']>;

/** The night as it happens, for ghosts only: the Mafia's picks and chat, the Doctor's protection, the Detective's search. */
export function TonightPanel({ tonight, players }: { tonight: Tonight; players: PublicPlayer[] }) {
  const name = (id: string | null) => (id ? (players.find((p) => p.id === id)?.name ?? 'Unknown') : null);
  const { mafia } = tonight;
  const picks = mafia.picks.filter((p) => p.targetId);
  return (
    <section data-testid="tonight" className="flex flex-col gap-2 border border-gold/30 bg-noir/60 p-3 text-ph-md">
      <h3 className="text-ph-md uppercase tracking-widest text-cream/60">Tonight</h3>
      <p className="break-words text-cream">
        <span className="text-[#e0584f]">Mafia: </span>
        {mafia.lockedTargetId
          ? `agreed on ${name(mafia.lockedTargetId)}.`
          : picks.length
            ? picks.map((p) => `${name(p.playerId)} → ${name(p.targetId)}${p.confirmed ? ' ✓' : ''}`).join(', ')
            : 'still deciding…'}
      </p>
      {mafia.chat.length > 0 && (
        <div data-testid="tonight-chat" className="flex max-h-24 flex-col gap-1 overflow-y-auto border-l-2 border-blood/50 pl-2 text-ph-sm text-cream/75">
          {mafia.chat.map((m) => (
            <p key={m.seq} className="break-words">
              <span className="opacity-60">{m.name}: </span>
              {m.text}
            </p>
          ))}
        </div>
      )}
      <p className="break-words text-cream">
        <span className="text-gold">Doctor: </span>
        {tonight.protectingId ? `guards ${name(tonight.protectingId)}.` : 'has not chosen.'}
      </p>
      {tonight.guardingId && (
        <p data-testid="tonight-guard" className="break-words text-cream">
          <span className="text-gold">Bodyguard: </span>
          {`guards ${name(tonight.guardingId)}.`}
        </p>
      )}
      <p className="break-words text-cream">
        <span className="text-gold">Detective: </span>
        {tonight.investigation ? `${tonight.investigation.targetName}: ${tonight.investigation.text}` : 'has not searched yet.'}
      </p>
    </section>
  );
}
