import { describe, expect, it } from 'vitest';
import { skylineModel } from './skylineModel';

describe('skyline model', () => {
  const model = skylineModel();
  it('has real depth: at least 4 parallax layers, far to near', () => {
    expect(model.layers.length).toBeGreaterThanOrEqual(4);
    const speeds = model.layers.map((l) => l.seconds);
    expect([...speeds].sort((a, b) => b - a)).toEqual(speeds); // nearer layers move faster (shorter period)
  });
  it('mixes building kinds (Art Deco, spires, water towers, a church)', () => {
    const kinds = new Set(model.layers.flatMap((l) => l.buildings.map((b) => b.kind)));
    for (const k of ['slab', 'deco', 'needle', 'tank', 'church']) expect(kinds).toContain(k);
  });
  it('is deterministic and keeps element counts capped for a 4K TV', () => {
    expect(skylineModel()).toEqual(model);
    expect(model.layers.reduce((n, l) => n + l.buildings.length, 0)).toBeLessThanOrEqual(90);
    expect(model.layers.reduce((n, l) => n + l.windowCount, 0)).toBeLessThanOrEqual(1100);
  });
  it('lit windows come in three slowly flipping groups per layer', () => {
    for (const l of model.layers.filter((x) => x.windowCount > 0)) expect(l.windowGroups).toHaveLength(3);
  });
});
