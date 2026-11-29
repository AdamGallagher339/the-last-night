import { buildHowTo, type LobbyPublicView } from '@tln/shared';
import { HowToOverlay } from './HowToOverlay';

/** The small lobby button that opens the rules full-screen. State lives in the lobby so the attract loop can pause. */
export function HowToButton({ view, open, onOpenChange }: { view: Pick<LobbyPublicView, 'settings' | 'difficulty'>; open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <>
      <button
        type="button"
        data-testid="howto-open"
        onClick={() => onOpenChange(true)}
        className="border border-gold/60 px-[1.2vw] py-[0.3vw] font-display text-[1.5vw] leading-tight text-gold hover:bg-gold/20"
      >
        How to play
      </button>
      {open && <HowToOverlay cards={buildHowTo(view.settings, view.difficulty)} onClose={() => onOpenChange(false)} />}
    </>
  );
}
