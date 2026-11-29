/** One grain tile, drawn once by the browser (static feTurbulence as an image); only its position steps. */
const GRAIN = `url("data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.9 0'/></filter><rect width='240' height='240' filter='url(#n)'/></svg>",
)}")`;

/** Animated film grain over the whole frame. */
export function Grain({ opacity = 0.09 }: { opacity?: number }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-[31] overflow-hidden" aria-hidden>
      <div className="art-grain absolute inset-[-8%]" style={{ backgroundImage: GRAIN, backgroundSize: '240px 240px', opacity }} />
    </div>
  );
}

/** A warm flash that sweeps across when a scene opens, like a light leak between film reels. */
export function LightLeak() {
  return (
    <div
      className="art-leak pointer-events-none absolute inset-0 z-[32]"
      style={{ background: 'linear-gradient(105deg, rgba(255, 150, 60, 0.0) 10%, rgba(255, 170, 80, 0.55) 38%, rgba(255, 90, 60, 0.25) 55%, rgba(255, 150, 60, 0) 80%)' }}
      aria-hidden
    />
  );
}

/** Soft dark wash so the narration text stays readable over any art. */
export function Scrim({ strength = 0.45 }: { strength?: number }) {
  return (
    <div
      className="pointer-events-none absolute inset-0 z-[29]"
      style={{ background: `radial-gradient(ellipse 75% 55% at 50% 48%, rgba(5, 4, 4, ${strength}) 0%, rgba(5, 4, 4, ${strength * 0.55}) 55%, rgba(5, 4, 4, 0) 100%)` }}
      aria-hidden
    />
  );
}

export function Vignette() {
  return <div className="art-vignette" aria-hidden />;
}
