import './howto.css';
import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from './useReducedMotion';
import { buildHowTo, type LobbyPublicView } from '@tln/shared';
import { HowToCardView } from './HowToCardView';
import { useIdle } from './useIdle';

export const IDLE_MS = 20_000;
export const CARD_MS = 7_000;
/** Below this band height (as a share of the screen width) a card would not fit, so the loop stays out of the way. */
const MIN_BAND = 0.085;

interface Props {
  view: Pick<LobbyPublicView, 'settings' | 'difficulty' | 'locked'>;
  /** Settings or the full-screen rules are open: hold still. */
  paused: boolean;
  idleMs?: number;
  cardMs?: number;
}

/**
 * Lobby attract loop. It fills only the spare band between the guest list and the controls, starts after the host has
 * been idle, vanishes on any interaction, and never renders once the room is locked (the game has started).
 */
export function AttractLoop({ view, paused, idleMs = IDLE_MS, cardMs = CARD_MS }: Props) {
  const idle = useIdle(idleMs, paused || view.locked);
  const reduced = useReducedMotion();
  const [i, setI] = useState(0);
  const band = useRef<HTMLDivElement>(null);
  const [fits, setFits] = useState(true);
  const cards = buildHowTo(view.settings, view.difficulty);
  const show = idle && !paused && !view.locked;

  useEffect(() => {
    const el = band.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setFits(el.clientHeight >= window.innerWidth * MIN_BAND));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    if (!show) return;
    const id = setInterval(() => setI((n) => n + 1), cardMs);
    return () => clearInterval(id);
  }, [show, cardMs]);

  const at = i % cards.length;
  return (
    <div ref={band} data-testid="howto-band" className="min-h-0 flex-1 overflow-hidden">
      {show && fits && (
        <div key={reduced ? 'static' : at} data-testid="howto-loop" className={`h-full ${reduced ? '' : 'tln-howto-in'}`}>
          <HowToCardView card={cards[at]!} step={at + 1} of={cards.length} />
        </div>
      )}
    </div>
  );
}
