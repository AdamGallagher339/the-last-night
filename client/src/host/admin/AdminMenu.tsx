import { useEffect, useState, type ReactNode } from 'react';
import type { GamePublicView, Phase } from '@tln/shared';
import type { AdminActions } from '../../hooks/useHostGame';

/** Phases the host may skip (no one has anything to do) — the ending beat at gameOver is skipped locally by the TV. */
const SKIPPABLE: readonly Phase[] = ['intro', 'nightfall', 'morning', 'elimination', 'gameOver'];
const NIGHT_ACTION: readonly Phase[] = ['mafia', 'doctor', 'detective'];

type Confirm = { kind: 'end' } | { kind: 'restart' } | { kind: 'remove'; id: string; name: string };

const isTyping = (target: EventTarget | null): boolean => {
  const el = target as HTMLElement | null;
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable === true);
};

function Btn({ testId, onClick, disabled, danger, children }: { testId: string; onClick: () => void; disabled?: boolean; danger?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={onClick}
      disabled={disabled}
      className={`border px-[1vw] py-[0.3vw] text-left transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
        danger ? 'border-blood/70 text-[#e0584f] enabled:hover:bg-blood/25' : 'border-gold/50 text-gold enabled:hover:bg-gold/20'
      }`}
    >
      {children}
    </button>
  );
}

const CONFIRM_TEXT = {
  end: 'End the game now? Nobody wins, and the final account is shown.',
  restart: 'Restart the whole game? Everyone goes back to the lobby.',
} as const;

export interface AdminMenuProps {
  view: GamePublicView;
  actions: AdminActions;
  /** Latest server error (e.g. the phase changed under the host's finger). */
  error: string | null;
}

/**
 * Discreet host controls. A small icon in the tray opens it; `A` and `Esc` toggle it. It only ever uses public
 * data (names, connection flags, the phase), so it cannot reveal roles or night actions, and every destructive
 * action asks for a second click. The server validates each action again.
 */
export function AdminMenu({ view, actions, error }: AdminMenuProps) {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState<Confirm | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
      if (e.key !== 'Escape' && e.key.toLowerCase() !== 'a') return;
      setOpen((o) => !o);
      setConfirm(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const toggle = () => {
    setOpen((o) => !o);
    setConfirm(null);
  };
  /** Runs an action; most close the menu so the TV is clear again (pause and removal keep it open). */
  const run = (fn: () => void, keepOpen = false) => {
    fn();
    setConfirm(null);
    if (!keepOpen) setOpen(false);
  };

  const running = view.phase !== 'lobby' && view.phase !== 'gameOver';
  const away = view.players.filter((p) => !p.connected);

  return (
    <div className="relative font-serif text-cream" data-testid="admin">
      <button
        type="button"
        data-testid="admin-toggle"
        onClick={toggle}
        aria-label="Host controls"
        aria-expanded={open}
        title="Host controls (A or Esc)"
        className="flex h-[3vw] min-h-[32px] w-[3vw] min-w-[32px] items-center justify-center rounded-full border border-gold/40 bg-noir/60 text-gold opacity-50 transition-opacity hover:opacity-100 focus-visible:opacity-100"
      >
        <svg viewBox="0 0 24 24" className="h-[60%] w-[60%]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <circle cx="12" cy="12" r="3" />
          <path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1" />
        </svg>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Host controls"
          data-testid="admin-menu"
          className="panel absolute right-0 top-full z-50 mt-[0.6vw] flex w-[26vw] min-w-[300px] flex-col gap-[0.5vw] p-[1.1vw] text-[max(14px,1.15vw)]"
        >
          <p className="font-display tracking-widest text-gold">HOST CONTROLS</p>
          <p data-testid="admin-hint" className="text-[0.85em] italic text-cream/60">
            Press A or Esc to open or close · M mutes sound
          </p>

          {confirm ? (
            <div className="flex flex-col gap-[0.5vw]" data-testid="admin-confirm-box">
              <p>{confirm.kind === 'remove' ? `Remove ${confirm.name}? They will not come back.` : CONFIRM_TEXT[confirm.kind]}</p>
              <Btn
                testId="admin-confirm"
                danger
                onClick={() =>
                  run(
                    confirm.kind === 'end' ? actions.endGame : confirm.kind === 'restart' ? actions.restartGame : () => actions.removePlayer(confirm.id),
                    confirm.kind === 'remove',
                  )
                }
              >
                {confirm.kind === 'end' ? 'Yes, end the game' : confirm.kind === 'restart' ? 'Yes, restart' : 'Yes, remove'}
              </Btn>
              <Btn testId="admin-cancel-confirm" onClick={() => setConfirm(null)}>
                Keep playing
              </Btn>
            </div>
          ) : (
            <>
              {view.paused ? (
                <Btn testId="admin-resume" onClick={() => run(actions.resume)}>
                  Resume the story
                </Btn>
              ) : (
                <Btn testId="admin-pause" disabled={!running} onClick={() => run(actions.pause, true)}>
                  Pause the story
                </Btn>
              )}
              <Btn testId="admin-restart-phase" disabled={!running} onClick={() => run(actions.restartPhase)}>
                Restart this phase
              </Btn>
              <Btn testId="admin-skip" disabled={!SKIPPABLE.includes(view.phase)} onClick={() => run(actions.skipCinematic)}>
                Skip this scene
              </Btn>
              <Btn testId="admin-advance" disabled={!running} onClick={() => run(actions.advancePhase)}>
                Advance to the next phase
              </Btn>
              <Btn testId="admin-cancel" disabled={!NIGHT_ACTION.includes(view.phase)} onClick={() => run(actions.cancelAction)}>
                Cancel waiting action
              </Btn>

              <div data-testid="admin-disconnected" className="mt-[0.3vw] flex flex-col gap-[0.3vw] border-t border-gold/30 pt-[0.5vw]">
                <p className="text-gold">Disconnected guests</p>
                {away.length === 0 ? (
                  <p className="italic text-cream/60">Everyone is here.</p>
                ) : (
                  away.map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-[0.8vw]">
                      <span className="truncate">{p.name}</span>
                      <Btn testId={`admin-remove-${p.id}`} danger onClick={() => setConfirm({ kind: 'remove', id: p.id, name: p.name })}>
                        Remove
                      </Btn>
                    </div>
                  ))
                )}
              </div>

              <div className="mt-[0.3vw] flex flex-col gap-[0.4vw] border-t border-gold/30 pt-[0.5vw]">
                <Btn testId="admin-end" danger disabled={!running} onClick={() => setConfirm({ kind: 'end' })}>
                  End the game…
                </Btn>
                <Btn testId="admin-restart-game" danger onClick={() => setConfirm({ kind: 'restart' })}>
                  Restart the whole game…
                </Btn>
              </div>
            </>
          )}
          {error && (
            <p role="alert" className="text-[#e0584f]">
              {error}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
export type { AdminActions };
