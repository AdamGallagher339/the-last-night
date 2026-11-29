import type { GhostPrivate, PublicPlayer } from '@tln/shared';
import { PortraitThumb } from '../../portraits/PortraitThumb';

/** Every player's role, for ghosts only. The living are listed first; the dead are dimmed. */
export function WhosWho({ roles, players, selfId }: { roles: GhostPrivate['roles']; players: PublicPlayer[]; selfId: string }) {
  const rows = players.map((p) => ({ p, role: roles.find((r) => r.playerId === p.id) })).sort((a, b) => Number(b.p.alive) - Number(a.p.alive));
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-ph-md uppercase tracking-widest text-cream/60">Who's who</h3>
      <ul data-testid="whos-who" className="flex flex-col gap-1">
        {rows.map(({ p, role }) => (
          <li key={p.id} className={`flex items-center justify-between gap-2 border border-cream/15 bg-noir/50 px-3 py-2 text-ph-md ${p.alive ? 'text-cream' : 'text-cream/45'}`}>
            <span className="flex min-w-0 items-center gap-2">
              <PortraitThumb id={p.portrait} dead={!p.alive} className="h-8 w-7" />
              <span className="truncate">
              {p.name}
              {p.id === selfId && <span className="text-cream/50"> (you)</span>}
              {!p.alive && <span className="text-cream/50"> · dead</span>}
              </span>
            </span>
            <span className={`shrink-0 font-display ${role?.team === 'mafia' ? 'text-[#e0584f]' : role?.team === 'neutral' ? 'text-cream' : 'text-gold'}`}>{role?.roleName ?? '?'}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
