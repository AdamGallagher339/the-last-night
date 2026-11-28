import { useEffect, useState } from 'react';
import type { RoleDefinition } from '@tln/shared';
import { RoleCard } from './RoleCard';

/** How long a peek at the role stays up if the player forgets to hide it. */
const AUTO_HIDE_MS = 8000;

/** Available all game. The role is not in the DOM until tapped; it hides on tap or after a short timeout. */
export function MyRoleButton({ role }: { role: RoleDefinition }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => setOpen(false), AUTO_HIDE_MS);
    return () => clearTimeout(id);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-4 min-h-[48px] self-center border border-gold/40 bg-charcoal/80 px-6 font-display text-ph-md text-gold active:bg-brown"
      >
        My role
      </button>
      {open && (
        <div className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-noir/95 p-4" onClick={() => setOpen(false)}>
          <RoleCard role={role} onHide={() => setOpen(false)} />
        </div>
      )}
    </>
  );
}
