import { useEffect, useState } from 'react';

const EVENTS = ['pointerdown', 'pointermove', 'keydown', 'wheel'] as const;

/** True once nothing has been touched for `ms`; any interaction resets it. Never idle while `hold` is set. */
export function useIdle(ms: number, hold: boolean): boolean {
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    if (hold) {
      setIdle(false);
      return;
    }
    let timer = setTimeout(() => setIdle(true), ms);
    const touch = () => {
      clearTimeout(timer);
      setIdle(false);
      timer = setTimeout(() => setIdle(true), ms);
    };
    EVENTS.forEach((e) => window.addEventListener(e, touch, { passive: true }));
    return () => {
      clearTimeout(timer);
      EVENTS.forEach((e) => window.removeEventListener(e, touch));
    };
  }, [ms, hold]);
  return idle;
}
