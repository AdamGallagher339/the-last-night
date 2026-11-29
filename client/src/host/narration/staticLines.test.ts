import { describe, expect, it } from 'vitest';
import { STATIC_NARRATION_LINES } from '@tln/shared';
import { fixture } from '../testing/fixtures';
import type { SceneState } from '../sceneFor';
import { narrationFor } from './narrationFor';

const IDS: SceneState['id'][] = ['intro', 'nightfall', 'mafia', 'doctor', 'detective', 'sunrise', 'murder', 'discussion', 'voting', 'elimination', 'townVictory', 'mafiaVictory', 'jesterVictory', 'watch', 'storyEnds', 'sleeping'];

describe('STATIC_NARRATION_LINES', () => {
  it('contains every narration line that has no player name in it', () => {
    const staticSet = new Set(STATIC_NARRATION_LINES);
    const seen = new Set<string>();
    for (const morning of [{ kind: 'saved' }, { kind: 'quiet' }] as const) {
      const view = fixture('morning', 0, { morning });
      for (const id of IDS) for (let step = 0; step < 4; step++) for (const l of narrationFor({ id, step } as SceneState, view)) seen.add(l);
    }
    // Names fall back to "Someone"/"Unknown" in this view; those lines are dynamic by nature.
    const missing = [...seen].filter((l) => !staticSet.has(l) && !/someone|unknown/i.test(l));
    expect(missing).toEqual([]);
    for (const l of ['THE MAFIA ARE DECIDING...', 'CAST YOUR VOTES.', 'The story ends here.', 'THE TOWN HAS WON.']) expect(staticSet.has(l)).toBe(true);
  });
});
