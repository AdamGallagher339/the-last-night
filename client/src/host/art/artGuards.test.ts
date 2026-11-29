import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const dir = __dirname;
const files = readdirSync(dir).filter((f) => /\.(tsx?|css)$/.test(f) && !f.includes('.test.'));

describe('art kit guards', () => {
  it('has files and keeps each under 300 lines', () => {
    expect(files.length).toBeGreaterThan(10);
    for (const f of files) expect(readFileSync(join(dir, f), 'utf8').split('\n').length, f).toBeLessThanOrEqual(300);
  });

  const css = readdirSync(dir).filter((f) => f.endsWith('.css')).map((f) => readFileSync(join(dir, f), 'utf8')).join('\n');
  it('switches all art animation off under prefers-reduced-motion', () => {
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*{[^@]*\.tv-art[^{]*{[^}]*animation:\s*none/);
  });
  it('animates only transform and opacity (no filter/box-shadow/background keyframes)', () => {
    const frames = [...css.matchAll(/@keyframes[^{]+{([\s\S]*?)\n}/g)].map((m) => m[1]!);
    expect(frames.length).toBeGreaterThan(8);
    for (const f of frames) expect(f, f).not.toMatch(/filter|box-shadow|background|width|height|top|left/);
  });
  it('uses no SVG filters in components (the one static grain tile in Cinematic.tsx is drawn once and never animated)', () => {
    for (const f of files.filter((x) => x.endsWith('.tsx') && x !== 'Cinematic.tsx')) expect(readFileSync(join(dir, f), 'utf8'), f).not.toMatch(/<filter|filter=|feGaussian/);
  });
});
