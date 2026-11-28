import { describe, expect, it } from 'vitest';
import type { SceneId } from '../host/sceneFor';
import { countdownCue, cuesFor } from './cues';

describe('cuesFor', () => {
  it('has a bed for every scene', () => {
    const ids: SceneId[] = ['intro', 'nightfall', 'sleeping', 'mafia', 'doctor', 'detective', 'sunrise', 'murder', 'discussion', 'voting', 'elimination', 'townVictory', 'mafiaVictory', 'storyEnds'];
    for (const id of ids) expect(cuesFor({ id, step: 0 }).bed, id).not.toBeNull();
  });

  it('night scenes share one bed so moving between turns never restarts it', () => {
    const beds = (['nightfall', 'sleeping', 'mafia', 'doctor', 'detective'] as const).map((id) => cuesFor({ id, step: 0 }).bed);
    expect(new Set(beds)).toEqual(new Set(['night']));
  });

  it('nightfall swells once, at the first beat', () => {
    expect(cuesFor({ id: 'nightfall', step: 0 }).sting?.id).toBe('suspense');
    expect(cuesFor({ id: 'nightfall', step: 1 }).sting).toBeUndefined();
  });

  it('the murder sting lands during the cinematic and never on the headline', () => {
    const cinematic = cuesFor({ id: 'murder', step: 0 });
    expect(cinematic.sting?.id).toBe('murder');
    expect(cinematic.sting!.delayMs).toBeGreaterThan(1000);
    expect(cuesFor({ id: 'murder', step: 1 }).sting).toBeUndefined();
  });

  it('morning is bright, victory is major and defeat is minor', () => {
    expect(cuesFor({ id: 'sunrise', step: 0 }).bed).toBe('morning');
    expect(cuesFor({ id: 'townVictory', step: 0 }).bed).toBe('victory');
    expect(cuesFor({ id: 'mafiaVictory', step: 0 }).bed).toBe('defeat');
    expect(cuesFor({ id: 'storyEnds', step: 0 }).bed).toBe('ambience'); // neutral: nobody won
  });

  it('is pure: the same scene gives the same cues', () => {
    expect(cuesFor({ id: 'voting', step: 1 })).toEqual(cuesFor({ id: 'voting', step: 1 }));
  });
});

describe('countdownCue', () => {
  it('ticks through the last ten seconds of a vote and rings at zero', () => {
    expect(countdownCue('voting', 11)).toBeNull();
    for (let s = 10; s >= 1; s--) expect(countdownCue('voting', s)).toBe('tick');
    expect(countdownCue('voting', 0)).toBe('bell');
    expect(countdownCue('runoff', 3)).toBe('tick');
  });

  it('is silent outside voting phases', () => {
    expect(countdownCue('discussion', 3)).toBeNull();
    expect(countdownCue('mafia', 0)).toBeNull();
  });
});
