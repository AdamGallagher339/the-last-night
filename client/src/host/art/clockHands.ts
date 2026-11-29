/**
 * Clock-tower hands for a countdown. One second left reads one minute before twelve, so both hands
 * meet at 12 exactly when the countdown ends. Angles are degrees clockwise from 12 (negative = before twelve).
 */
export function clockHands(remainingMs: number | null): { minute: number; hour: number } {
  const minutes = remainingMs && remainingMs > 0 ? remainingMs / 1000 : 0;
  if (minutes === 0) return { minute: 0, hour: 0 };
  return { minute: -(minutes % 60) * 6, hour: -(minutes / 60) * 30 };
}
