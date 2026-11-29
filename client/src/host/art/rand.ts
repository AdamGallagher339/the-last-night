/** Deterministic pseudo-random in [0,1): art never changes between renders or reloads. */
export function rand(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}
