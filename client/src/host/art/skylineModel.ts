import { rand } from './rand';
import { BODY, kindPath, type Building, type Kind } from './skylineShapes';

export interface Layer {
  depth: number;
  /** Parallax period in seconds (nearer layers are quicker). */
  seconds: number;
  /** How far the layer drifts, % of its width. */
  dx: number;
  buildings: Building[];
  /** Silhouette path for the whole layer. */
  d: string;
  /** Three groups of lit windows; each group flips on and off on its own slow clock. */
  windowGroups: [string, string, string];
  windowCount: number;
}

interface Config { count: number; min: number; max: number; seconds: number; dx: number; seed: number; windows: boolean; features: Record<number, Kind> }

const CONFIGS: Config[] = [
  { count: 14, min: 90, max: 190, seconds: 150, dx: 1.2, seed: 3, windows: false, features: { 3: 'needle', 9: 'deco' } },
  { count: 10, min: 150, max: 270, seconds: 100, dx: 2, seed: 11, windows: true, features: { 2: 'deco', 5: 'tank', 7: 'church' } },
  { count: 8, min: 200, max: 340, seconds: 65, dx: 3, seed: 23, windows: true, features: { 1: 'needle', 3: 'tank', 6: 'deco' } },
  { count: 6, min: 250, max: 400, seconds: 42, dx: 4.5, seed: 37, windows: true, features: { 0: 'deco', 2: 'church', 3: 'deco', 4: 'tank' } },
];

const W = 1600;

function layer(c: Config, depth: number): Layer {
  const raw = Array.from({ length: c.count }, (_, i) => 0.85 + rand(c.seed + i * 3) * 0.35);
  const sum = raw.reduce((a, b) => a + b, 0);
  let x = 0;
  const buildings: Building[] = raw.map((r, i) => {
    const w = (r / sum) * W;
    const kind: Kind = c.features[i] ?? (rand(c.seed * 7 + i) < 0.4 ? 'deco' : 'slab');
    const b = { x, w: kind === 'church' ? w * 1.15 : w, h: c.min + rand(c.seed + i * 5 + 1) * (c.max - c.min), kind };
    x += w;
    return b;
  });
  const groups: [string[], string[], string[]] = [[], [], []];
  let count = 0;
  if (c.windows) {
    buildings.forEach((b, i) => {
      const body = BODY[b.kind](b);
      const cols = Math.min(7, Math.floor(body.w / 20));
      const rows = Math.min(7, Math.floor(body.h / 28));
      for (let r = 0; r < rows; r++)
        for (let k = 0; k < cols; k++) {
          const s = c.seed * 1000 + i * 77 + r * 11 + k;
          if (rand(s) > 0.42) continue;
          groups[Math.floor(rand(s + 0.5) * 3)]!.push(`M${(body.x + 4 + k * 20).toFixed(0)} ${(body.y + 6 + r * 28).toFixed(0)}h8v12h-8z`);
          count++;
        }
    });
  }
  return {
    depth, seconds: c.seconds, dx: c.dx, buildings,
    d: buildings.map(kindPath).join(''),
    windowGroups: [groups[0].join(''), groups[1].join(''), groups[2].join('')],
    windowCount: count,
  };
}

/** The Blackwood skyline as data: pure and deterministic, so it is testable and cheap to render. */
export function skylineModel(): { layers: Layer[] } {
  return { layers: CONFIGS.map(layer) };
}
