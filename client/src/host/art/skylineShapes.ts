export type Kind = 'slab' | 'deco' | 'needle' | 'tank' | 'church';
export interface Building { x: number; w: number; h: number; kind: Kind }

const BASE = 600;
const f = (n: number) => n.toFixed(1);
/** Closed polygon from absolute points. */
const poly = (pts: Array<[number, number]>) => `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`;

/** The rectangle of each building that can hold windows. */
export const BODY: Record<Kind, (b: Building) => { x: number; y: number; w: number; h: number }> = {
  slab: (b) => ({ x: b.x + 6, y: BASE - b.h + 8, w: b.w - 12, h: b.h - 16 }),
  deco: (b) => ({ x: b.x + 6, y: BASE - b.h * 0.62 + 6, w: b.w - 12, h: b.h * 0.62 - 14 }),
  needle: (b) => ({ x: b.x + 6, y: BASE - b.h * 0.8 + 6, w: b.w - 12, h: b.h * 0.8 - 14 }),
  tank: (b) => ({ x: b.x + 6, y: BASE - b.h + 66, w: b.w - 12, h: b.h - 76 }),
  church: (b) => ({ x: b.x + b.w * 0.34, y: BASE - b.h * 0.5 + 6, w: b.w * 0.62, h: b.h * 0.5 - 14 }),
};

const shape: Record<Kind, (b: Building) => string> = {
  slab: ({ x, w, h }) =>
    poly([[x, BASE], [x, BASE - h], [x + w * 0.1, BASE - h], [x + w * 0.1, BASE - h - 6], [x + w * 0.9, BASE - h - 6], [x + w * 0.9, BASE - h], [x + w, BASE - h], [x + w, BASE]]),
  deco: ({ x, w, h }) => {
    const yb = BASE - h * 0.62;
    const t = (k: number) => BASE - h * k;
    return poly([
      [x, BASE], [x, yb], [x + w * 0.1, yb], [x + w * 0.1, t(0.76)], [x + w * 0.22, t(0.76)], [x + w * 0.22, t(0.88)], [x + w * 0.36, t(0.88)],
      [x + w * 0.36, t(0.95)], [x + w * 0.5, BASE - h], [x + w * 0.64, t(0.95)], [x + w * 0.64, t(0.88)], [x + w * 0.78, t(0.88)],
      [x + w * 0.78, t(0.76)], [x + w * 0.9, t(0.76)], [x + w * 0.9, yb], [x + w, yb], [x + w, BASE],
    ]);
  },
  needle: ({ x, w, h }) => {
    const yb = BASE - h * 0.8;
    const yt = BASE - h * 0.93;
    return poly([
      [x, BASE], [x, yb], [x + w * 0.25, yb], [x + w * 0.25, yt], [x + w * 0.47, yt], [x + w * 0.495, BASE - h], [x + w * 0.505, BASE - h],
      [x + w * 0.53, yt], [x + w * 0.75, yt], [x + w * 0.75, yb], [x + w, yb], [x + w, BASE],
    ]);
  },
  tank: ({ x, w, h }) => {
    const top = BASE - h + 60; // the roof the water tower stands on
    const tx = x + w * 0.5;
    const body = poly([[x, BASE], [x, top], [x + w, top], [x + w, BASE]]);
    const legs = `M${f(tx - 12)} ${f(top)}l3 -30h3l-3 30z M${f(tx + 12)} ${f(top)}l-3 -30h-3l3 30z`;
    const drum = poly([[tx - 17, top - 28], [tx - 17, top - 52], [tx + 17, top - 52], [tx + 17, top - 28]]);
    const roof = poly([[tx - 19, top - 52], [tx, top - 68], [tx + 19, top - 52]]);
    const stack = poly([[x + w * 0.1, top], [x + w * 0.1, top - 12], [x + w * 0.22, top - 12], [x + w * 0.22, top]]);
    return body + legs + drum + roof + stack;
  },
  church: ({ x, w, h }) => {
    const yn = BASE - h * 0.5;
    const tw = w * 0.3;
    const yt = BASE - h * 0.72;
    const cx = x + tw / 2;
    const nave = poly([[x + tw, BASE], [x + tw, yn + 14], [x + w * 0.67, yn], [x + w, yn + 14], [x + w, BASE]]);
    const tower = poly([[x, BASE], [x, yt], [x + tw * 0.08, yt], [x + tw * 0.08, yt - 10], [x + tw * 0.92, yt - 10], [x + tw * 0.92, yt], [x + tw, yt], [x + tw, BASE]]);
    const spire = poly([[x + tw * 0.1, yt - 10], [cx - 1.5, BASE - h + 20], [cx + 1.5, BASE - h + 20], [x + tw * 0.9, yt - 10]]);
    const cross = `M${f(cx - 1)} ${f(BASE - h + 20)}v-22h2v22z M${f(cx - 6)} ${f(BASE - h)}h12v2h-12z`;
    return nave + tower + spire + cross;
  },
};

export const kindPath = (b: Building): string => shape[b.kind](b);
