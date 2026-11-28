import { createContext, useContext, useEffect, useState } from 'react';

/** Format whole seconds as m:ss. */
export const formatClock = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/** While the host has paused, the game provides the pause moment here and every countdown stands still at it. */
export const PausedClock = createContext<number | null>(null);

/**
 * Counts down to `endsAt` (server epoch ms). The server sends no timestamp, so this trusts the phone's clock:
 * a skewed phone shows a skewed timer, but game rules are enforced by the server's own timer, never this one.
 */
export function Countdown({ endsAt, className = '' }: { endsAt: number | null; className?: string }) {
  const frozenAt = useContext(PausedClock);
  const [tick, setNow] = useState(() => Date.now());
  const now = frozenAt ?? tick;
  useEffect(() => {
    if (endsAt === null) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [endsAt]);
  if (endsAt === null) return null;
  const left = Math.max(0, Math.ceil((endsAt - now) / 1000));
  return (
    <span data-testid="countdown" className={`font-display tabular-nums ${left <= 5 ? 'text-blood' : 'text-gold'} ${className}`} aria-label="Time left">
      {formatClock(left)}
    </span>
  );
}
