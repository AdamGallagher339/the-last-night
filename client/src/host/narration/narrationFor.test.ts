import { describe, expect, it } from 'vitest';
import { fixture } from '../testing/fixtures';
import type { SceneState } from '../sceneFor';
import { narrationFor } from './narrationFor';

const at = (id: SceneState['id'], step = 0): SceneState => ({ id, step });
const ROLE = /mafia|detective|doctor|civilian/i;

describe('narrationFor', () => {
  it('reads each intro line by beat', () => {
    const lines = [0, 1, 2, 3].map((s) => narrationFor(at('intro', s), fixture('intro'))[0]);
    expect(new Set(lines).size).toBe(4);
    expect(lines[0]).toContain('1927');
  });

  it('covers nightfall and the three night turns', () => {
    expect(narrationFor(at('nightfall', 0), fixture('nightfall'))).toEqual(['THE TOWN IS FALLING ASLEEP...']);
    expect(narrationFor(at('nightfall', 1), fixture('nightfall'))).toEqual(['EVERYONE CLOSE YOUR EYES.']);
    expect(narrationFor(at('mafia'), fixture('mafia'))).toEqual(['THE MAFIA ARE DECIDING...']);
    expect(narrationFor(at('doctor'), fixture('doctor'))).toEqual(['THE DOCTOR IS MAKING THEIR ROUNDS...']);
    expect(narrationFor(at('detective'), fixture('detective'))).toEqual(['THE DETECTIVE IS INVESTIGATING...']);
  });

  it('sunrise, then the morning outcome with the killed name, saved, or quiet', () => {
    expect(narrationFor(at('sunrise'), fixture('morning'))).toEqual(['THE SUN RISES OVER BLACKWOOD...']);
    expect(narrationFor(at('murder', 0), fixture('morning', 0, { morning: { kind: 'killed', playerId: 'clara' } }))).toEqual([]); // silent cinematic
    const killed = narrationFor(at('murder', 1), fixture('morning', 0, { morning: { kind: 'killed', playerId: 'clara' } }));
    expect(killed.join(' ')).toContain('CLARA WAS FOUND DEAD');
    expect(narrationFor(at('murder', 1), fixture('morning', 0, { morning: { kind: 'saved' } })).join(' ')).toContain('SPARED');
    expect(narrationFor(at('murder', 1), fixture('morning', 0, { morning: { kind: 'quiet' } }))).toEqual(['The night passed in unusual silence.']);
  });

  it('discussion and voting', () => {
    expect(narrationFor(at('discussion'), fixture('discussion'))).toEqual(['THE TOWN IS AWAKE.']);
    expect(narrationFor(at('voting', 1), fixture('voting'))).toEqual(['CAST YOUR VOTES.']);
    const runoff = fixture('runoff', 0, { voting: { round: 'runoff', candidates: ['alice', 'bertie'], voted: [] } });
    expect(narrationFor(at('voting', 1), runoff)).toEqual(['A TIE. VOTE AGAIN.', 'Alice or Bertie']);
  });

  it('vote results: eliminated, runoff, none', () => {
    const round = (outcome: unknown) => ({ round: 'main' as const, votes: [], tally: [], outcome: outcome as never });
    const e = narrationFor(at('voting', 0), fixture('elimination', 0, { voteRounds: [round({ kind: 'eliminated', playerId: 'dmitri' })] }));
    expect(e[0]).toBe('THE TOWN HAS SPOKEN.');
    expect(e.join(' ')).toContain('Dmitri');
    const r = narrationFor(at('voting', 0), fixture('runoff', 0, { voteRounds: [round({ kind: 'runoff', candidates: ['alice', 'finn'] })] }));
    expect(r.join(' ')).toMatch(/Alice and Finn/);
    const n = narrationFor(at('voting', 0), fixture('elimination', 0, { voteRounds: [round({ kind: 'none' })] }));
    expect(n.join(' ')).toMatch(/no one/i);
  });

  it('elimination names the player, never a role', () => {
    const lines = narrationFor(at('elimination'), fixture('elimination', 0, { elimination: { playerId: 'elsie' } }));
    expect(lines[0]).toBe('ELSIE HAS BEEN ELIMINATED.');
    expect(lines.join(' ')).not.toMatch(ROLE);
    expect(narrationFor(at('elimination'), fixture('elimination', 0, { elimination: { playerId: null } }))).toEqual(['NO ONE WAS ELIMINATED.']);
  });

  it('endings and silent scenes', () => {
    expect(narrationFor(at('townVictory'), fixture('gameOver', 0, { winner: 'town' }))[0]).toBe('THE TOWN HAS WON.');
    expect(narrationFor(at('mafiaVictory'), fixture('gameOver', 0, { winner: 'mafia' }))[0]).toBe('THE MAFIA HAS TAKEN BLACKWOOD.');
    expect(narrationFor(at('storyEnds'), fixture('gameOver'))).toEqual(['The story ends here.']);
    expect(narrationFor(at('sleeping'), fixture('lobby'))).toEqual([]);
  });

  it('no role words in the day scenes', () => {
    const view = fixture('morning', 0, { morning: { kind: 'killed', playerId: 'alice' } });
    for (const id of ['sunrise', 'murder', 'discussion', 'voting', 'elimination'] as const) {
      expect(narrationFor(at(id, 1), view).join(' ')).not.toMatch(ROLE);
    }
  });
});
