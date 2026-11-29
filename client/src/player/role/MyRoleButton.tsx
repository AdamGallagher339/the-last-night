import { useEffect, useRef, useState } from 'react';
import type { CasebookEntry, RoleDefinition } from '@tln/shared';
import { Casebook } from './Casebook';
import { RoleCard } from './RoleCard';

/** How long a peek at the role stays up if the player forgets to hide it. */
const AUTO_HIDE_MS = 8000;
/** A press this long counts as "hold to peek": the card hides again when the finger lifts. */
const HOLD_MS = 400;

/**
 * Available all game. The role is not in the DOM until tapped (or held); it hides on tap or after a short timeout.
 * Holding the button is an accessibility alternative to tapping: the role shows while held and hides on release.
 * `casebook` is passed for the Detective only; it shows under the role card and is just as hidden until revealed.
 */
export function MyRoleButton({ role, casebook }: { role: RoleDefinition; casebook?: CasebookEntry[] }) {
  const [open, setOpen] = useState(false);
  const holdTimer = useRef<ReturnType<typeof setTimeout>>();
  const held = useRef(false);
  const swallowClick = useRef(false);

  useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => setOpen(false), AUTO_HIDE_MS);
    return () => clearTimeout(id);
  }, [open]);
  useEffect(() => () => clearTimeout(holdTimer.current), []);

  const press = (e: React.PointerEvent<HTMLButtonElement>) => {
    held.current = false;
    swallowClick.current = false;
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId); // so the release lands here, not on the card that appears
    } catch {
      /* synthetic pointers cannot be captured */
    }
    clearTimeout(holdTimer.current);
    holdTimer.current = setTimeout(() => {
      held.current = true;
      setOpen(true);
    }, HOLD_MS);
  };
  const release = () => {
    clearTimeout(holdTimer.current);
    if (held.current) {
      held.current = false;
      swallowClick.current = true; // the click that follows a long press must not reopen the card
      setOpen(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onPointerDown={press}
        onPointerUp={release}
        onPointerCancel={release}
        onClick={() => (swallowClick.current ? (swallowClick.current = false) : setOpen(true))}
        onContextMenu={(e) => e.preventDefault()}
        className="mt-4 min-h-[48px] select-none self-center border border-gold/40 bg-charcoal/80 px-6 font-display text-ph-md text-gold active:bg-brown"
      >
        My role
        <span className="block text-ph-sm font-serif italic text-gold/60">tap, or hold to peek</span>
      </button>
      {open && (
        <div className="fixed inset-0 z-40 flex flex-col items-center justify-start gap-4 overflow-y-auto bg-noir/95 p-4" onClick={() => setOpen(false)}>
          <RoleCard role={role} onHide={() => setOpen(false)} />
          {casebook && <Casebook entries={casebook} />}
        </div>
      )}
    </>
  );
}
