import { describe, expect, it } from 'vitest';
import { PORTRAIT_IDS, isPortraitId } from '../portraits';
import { createGame } from './state';
import { publicView } from './views';

const people = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `N${i}` }));

describe('portraits in the engine', () => {
  it('keeps the chosen portrait in the public view all game, and fills a missing one', () => {
    const s = createGame({ players: [{ id: 'a', name: 'A', portrait: 'sailor' }, ...people(5).slice(1)], difficulty: 'normal', now: 0 });
    const view = publicView(s);
    expect(view.players[0]!.portrait).toBe('sailor');
    for (const p of view.players) expect(isPortraitId(p.portrait)).toBe(true);
  });
  it('does not correlate with roles: the same portraits give different roles across seeds, and the public view has no role key', () => {
    const roleSets = new Set<string>();
    for (let seed = 0; seed < 30; seed++) {
      let x = seed + 1;
      const rng = () => ((x = (x * 16807) % 2147483647) / 2147483647);
      const s = createGame({ players: people(7).map((p, i) => ({ ...p, portrait: PORTRAIT_IDS[i]! })), difficulty: 'normal', now: 0, rng });
      roleSets.add(s.players.map((p) => p.role).join());
      expect(JSON.stringify(publicView(s).players)).not.toMatch(/role|team/);
    }
    expect(roleSets.size).toBeGreaterThan(1);
  });
});
