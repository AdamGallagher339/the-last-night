/** Fog + film grain overlays shared by every screen. */
export function Atmosphere() {
  return (
    <>
      <div className="fog-layer" aria-hidden />
      <div className="film-grain" aria-hidden />
    </>
  );
}
