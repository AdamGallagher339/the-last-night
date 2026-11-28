/** m:ss remaining until `endsAt` (never negative). The caller owns the clock so scenes stay in sync. */
export function Countdown({ endsAt, now, className = 'tv-count' }: { endsAt: number | null; now: number; className?: string }) {
  const seconds = endsAt === null ? 0 : Math.max(0, Math.ceil((endsAt - now) / 1000));
  const text = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  return (
    <p data-testid="countdown" aria-label={`${seconds} seconds remaining`} className={`${className} tv-glow ${seconds <= 10 ? 'tv-red' : 'text-gold'}`}>
      {text}
    </p>
  );
}
