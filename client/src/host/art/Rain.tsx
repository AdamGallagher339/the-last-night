/** Slanted streaks inside one tile. Every streak sits wholly inside the tile so it repeats seamlessly. */
function tile(w: number, h: number, alpha: number, stroke: number): string {
  const lines = [[12, 10, 4, 38], [34, 70, 26, 112], [58, 30, 50, 66], [80, 120, 72, 150], [20, 150, 12, 186], [66, 190, 58, 226], [42, 230, 36, 262], [88, 250, 82, 280], [6, 100, 2, 124]]
    .map(([x1, y1, x2, y2]) => `<line x1='${x1}' y1='${y1}' x2='${x2}' y2='${y2}'/>`)
    .join('');
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='100' height='300' viewBox='0 0 100 300'><g stroke='rgba(225,225,235,${alpha})' stroke-width='${stroke}' stroke-linecap='round'>${lines}</g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 0 0 / ${w}vw ${h}vw`;
}

/**
 * Light rain: two tiled layers of streaks (far = finer, near = longer) that translate by exactly one tile per
 * loop, so the motion is seamless and costs only a transform.
 */
export function Rain({ strength = 1 }: { strength?: number }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" style={{ opacity: strength }} aria-hidden>
      <div className="art-rain-far absolute inset-[-14vw]" style={{ background: tile(8, 24, 0.13, 1) }} />
      <div className="art-rain-near absolute inset-[-14vw]" style={{ background: tile(12, 36, 0.2, 1.3) }} />
    </div>
  );
}
