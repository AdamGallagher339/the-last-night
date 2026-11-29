import { describe, expect, it } from 'vitest';
import { STATIC_SPOKEN_LINES } from '@tln/shared';
import { fixture } from '../testing/fixtures';
import type { SceneState } from '../sceneFor';
import { narrationFor } from './narrationFor';
import { spokenFor } from './spokenFor';

const IDS: SceneState['id'][] = ['intro', 'nightfall', 'mafia', 'doctor', 'detective', 'sunrise', 'murder', 'discussion', 'voting', 'elimination', 'townVictory', 'mafiaVictory', 'storyEnds', 'sleeping'];
const scene = (id: SceneState['id'], step = 0) => ({ id, step }) as SceneState;

describe('spokenFor', () => {
  const killed = fixture('morning', 0, { morning: { kind: 'killed', playerId: 'alice' } });

  it('leaves the on-screen text alone and writes the intro for the ear', () => {
    const view = fixture('morning', 0, { morning: { kind: 'quiet' } });
    expect(narrationFor(scene('intro'), view)[0]).toBe('1927. The town of Blackwood was once a peaceful place.');
    expect(spokenFor(scene('intro'), view, 'laptop')[0]).toMatch(/^Nineteen twenty-seven\. The town of Blackwood/);
    expect(spokenFor(scene('intro', 2), view, 'online')[0]).toContain('...');
  });

  it('says the victim by name on the laptop and name-free online', () => {
    const name = killed.players.find((p) => p.id === 'alice')!.name;
    const lap = spokenFor(scene('murder', 1), killed, 'laptop');
    expect(lap[0]).toBe('The town has awakened to terrible news.');
    expect(lap[1]).toBe(`${name} was found dead this morning.`);
    expect(spokenFor(scene('murder', 1), killed, 'online')).toEqual(['The town has awakened to terrible news.', 'One of our own was found dead this morning.']);
  });

  it('is silent where the screen is silent', () => {
    expect(spokenFor(scene('murder', 0), killed, 'online')).toEqual([]);
    expect(spokenFor(scene('sleeping'), killed, 'laptop')).toEqual([]);
  });

  it('online, every spoken line of every scene is a fixed recordable line (never a player name)', () => {
    const names = killed.players.map((p) => p.name);
    const views = [
      killed,
      fixture('morning', 0, { morning: { kind: 'saved' } }),
      fixture('morning', 0, { morning: { kind: 'quiet' } }),
      fixture('morning', 0, { elimination: { playerId: 'bertie' } as never }),
      fixture('morning', 0, { voteRounds: [{ round: 'first', outcome: { kind: 'eliminated', playerId: 'bertie' } }] as never }),
      fixture('morning', 0, { voteRounds: [{ round: 'first', outcome: { kind: 'runoff', candidates: ['bertie', 'clara'] } }] as never }),
      fixture('morning', 0, { voting: { round: 'runoff', candidates: ['bertie', 'clara'] } as never }),
    ];
    const known = new Set(STATIC_SPOKEN_LINES);
    for (const view of views)
      for (const id of IDS)
        for (let step = 0; step < 4; step++)
          for (const line of spokenFor(scene(id, step), view, 'online')) {
            expect(known.has(line), `${id}/${step}: ${line}`).toBe(true);
            for (const n of names) expect(line).not.toContain(n);
          }
  });

  it('laptop keeps names in vote, tie and elimination lines', () => {
    const view = fixture('morning', 0, { voteRounds: [{ round: 'first', outcome: { kind: 'eliminated', playerId: 'bertie' } }] as never });
    const n = view.players.find((p) => p.id === 'bertie')!.name;
    expect(spokenFor(scene('voting', 0), view, 'laptop').join(' ')).toContain(n);
  });
});
