import { describe, expect, it } from 'vitest';
import { buildHowTo, roleGlossary } from './howto';
import { DEFAULT_SETTINGS, type GameSettings } from './settings';

const withS = (over: Partial<GameSettings>): GameSettings => ({ ...DEFAULT_SETTINGS, ...over });
const text = (cards: { title: string; text: string }[]) => cards.map((c) => `${c.title} ${c.text}`).join('\n');

describe('buildHowTo', () => {
  it('the classic game: the five core rules, the timers, no optional roles, no Difficult card', () => {
    const cards = buildHowTo(DEFAULT_SETTINGS, 'normal');
    expect(cards.map((c) => c.id)).toEqual(['roles', 'night', 'helpers', 'day', 'win', 'timers']);
    expect(text(cards)).toMatch(/secret role/i);
    expect(text(cards)).toMatch(/all must agree/i);
    expect(text(cards)).not.toMatch(/bodyguard|mayor|jester/i);
  });

  it('adds one card per toggled role, with the registry text', () => {
    const cards = buildHowTo(withS({ bodyguard: true, jester: true }), 'normal');
    expect(cards.map((c) => c.id)).toEqual(expect.arrayContaining(['role-bodyguard', 'role-jester']));
    expect(cards.map((c) => c.id)).not.toContain('role-mayor');
    expect(cards.find((c) => c.id === 'role-jester')!.text).toContain('vote you out');
    expect(text(cards)).toMatch(/jester wins alone/i);
  });

  it('timers come from the settings, formatted', () => {
    const t = buildHowTo(withS({ familySeconds: 90, nightSeconds: 20, discussionSeconds: 300, voteSeconds: 45 }), 'normal').find((c) => c.id === 'timers')!;
    expect(t.text).toContain('1:30 min');
    expect(t.text).toContain('20 s');
    expect(t.text).toContain('5 min');
    expect(t.text).toContain('45 s');
  });

  it('Difficult mode explains the Detective clues', () => {
    const d = buildHowTo(DEFAULT_SETTINGS, 'difficult').find((c) => c.id === 'difficult')!;
    expect(d.text).toMatch(/not alone/i);
    expect(d.text).toMatch(/not home/i);
    expect(d.text).toMatch(/quiet night/i);
    expect(buildHowTo(DEFAULT_SETTINGS, 'normal').some((c) => c.id === 'difficult')).toBe(false);
  });
});

describe('roleGlossary', () => {
  it('lists only the roles in this room', () => {
    expect(roleGlossary(DEFAULT_SETTINGS).map((r) => r.id)).toEqual(['mafia', 'detective', 'doctor', 'civilian']);
    expect(roleGlossary(withS({ mayor: true })).map((r) => r.id)).toEqual(['mafia', 'detective', 'doctor', 'civilian', 'mayor']);
  });
});
