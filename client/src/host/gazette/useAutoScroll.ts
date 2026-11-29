import { useEffect, type RefObject } from 'react';

/** Pixels per second the recap drifts, and the rests at the top and bottom. Slow enough to read from a sofa. */
export const SCROLL_PX_PER_SEC = 22;
export const SCROLL_REST_MS = 5000;
const TICK_MS = 50;

/**
 * Slowly scrolls an overflowing element down, rests at the bottom, returns to the top and repeats. Does nothing when
 * the content fits, and pauses while the pointer hovers (so the host can read or scroll by hand). The element is
 * always scrollable manually; this only adds the drift.
 */
export function useAutoScroll(ref: RefObject<HTMLElement | null>, deps: unknown[] = []): void {
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    let hover = false;
    let restUntil = Date.now() + SCROLL_REST_MS;
    let pos = 0;
    const enter = () => (hover = true);
    const leave = () => ((hover = false), (pos = el.scrollTop));
    el.addEventListener('pointerenter', enter);
    el.addEventListener('pointerleave', leave);
    const id = setInterval(() => {
      const max = el.scrollHeight - el.clientHeight;
      if (max <= 2 || hover || Date.now() < restUntil) return;
      pos += (SCROLL_PX_PER_SEC * TICK_MS) / 1000;
      if (pos >= max) {
        el.scrollTop = max;
        restUntil = Date.now() + SCROLL_REST_MS;
        pos = max + 1; // the next tick after the rest wraps to the top
        setTimeout(() => ((el.scrollTop = 0), (pos = 0)), SCROLL_REST_MS);
        return;
      }
      el.scrollTop = pos;
    }, TICK_MS);
    return () => {
      clearInterval(id);
      el.removeEventListener('pointerenter', enter);
      el.removeEventListener('pointerleave', leave);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, ...deps]);
}
