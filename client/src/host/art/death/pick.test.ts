import { describe, expect, it } from 'vitest';
import { CINEMATICS, MORNING_SCENES, pickScene, type MorningKind } from './pick';

const KINDS: MorningKind[] = ['killed', 'saved', 'quiet'];

describe('pickScene', () => {
  it('offers 4 murder, 2 saved and 2 quiet scenes', () => {
    expect(MORNING_SCENES.killed).toHaveLength(4);
    expect(MORNING_SCENES.saved).toHaveLength(2);
    expect(MORNING_SCENES.quiet).toHaveLength(2);
    expect(CINEMATICS).toContain('alley');
  });

  it('is deterministic for a room code and night (a TV reload shows the same scene)', () => {
    for (const k of KINDS) for (const n of [1, 2, 5, 9]) expect(pickScene(k, 'ABCD', n)).toBe(pickScene(k, 'ABCD', n));
  });

  it('never repeats the previous night, for any room', () => {
    for (let r = 0; r < 60; r++) {
      for (const k of KINDS) {
        for (let n = 2; n <= 14; n++) expect(pickScene(k, `R${r}`, n), `${k} ${r} night ${n}`).not.toBe(pickScene(k, `R${r}`, n - 1));
      }
    }
  });

  it('uses every murder scene across rooms and nights, and starts differently in different rooms', () => {
    const seen = new Set<string>();
    const firsts = new Set<string>();
    for (let r = 0; r < 40; r++) {
      firsts.add(pickScene('killed', `ROOM${r}`, 1));
      for (let n = 1; n <= 6; n++) seen.add(pickScene('killed', `ROOM${r}`, n));
    }
    expect([...seen].sort()).toEqual([...MORNING_SCENES.killed].sort());
    expect(firsts.size).toBeGreaterThan(1);
  });

  it('only returns scenes of the asked kind, and treats a bad night as night 1', () => {
    for (const k of KINDS) expect(MORNING_SCENES[k]).toContain(pickScene(k, 'XYZW', 3));
    expect(pickScene('killed', 'XYZW', 0)).toBe(pickScene('killed', 'XYZW', 1));
  });
});
