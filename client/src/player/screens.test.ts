import { describe, expect, it } from 'vitest';
import { pickScreen } from './screens';
import { priv, pub } from './testkit';

const mafiaView = (canAct: boolean) => ({
  teammates: [],
  mafia: { chat: [], picks: [], lockedTargetId: null, options: ['bob'], canAct },
});

describe('pickScreen', () => {
  it('waits until both views have arrived', () => {
    expect(pickScreen(null, null)).toBe('wait');
    expect(pickScreen(pub(), null)).toBe('wait');
    expect(pickScreen(null, priv('civilian'))).toBe('wait');
  });
  it('reveals the role during the intro', () => {
    expect(pickScreen(pub({ phase: 'intro' }), priv('mafia'))).toBe('reveal');
  });
  it('shows the sleep screen for nightfall and for every role that is not acting', () => {
    expect(pickScreen(pub({ phase: 'nightfall' }), priv('doctor'))).toBe('sleep');
    expect(pickScreen(pub({ phase: 'mafia' }), priv('civilian'))).toBe('sleep');
    expect(pickScreen(pub({ phase: 'mafia' }), priv('doctor', { doctor: { protectingId: null, options: [], canAct: false } }))).toBe('sleep');
    expect(pickScreen(pub({ phase: 'doctor' }), priv('mafia', mafiaView(false)))).toBe('sleep');
  });
  it('shows the acting role its own panel', () => {
    expect(pickScreen(pub({ phase: 'mafia' }), priv('mafia', mafiaView(true)))).toBe('mafia');
    expect(pickScreen(pub({ phase: 'doctor' }), priv('doctor', { doctor: { protectingId: null, options: ['ann'], canAct: true } }))).toBe('doctor');
    expect(pickScreen(pub({ phase: 'detective' }), priv('detective', { detective: { casebook: [], result: null, options: ['bob'], canAct: true } }))).toBe('detective');
  });
  it('keeps the detective panel up after the result arrives', () => {
    const result = { targetId: 'bob', targetName: 'Bob', kind: 'verdict' as const, text: 'Guilty' };
    expect(pickScreen(pub({ phase: 'detective' }), priv('detective', { detective: { casebook: [], result, options: [], canAct: false } }))).toBe('detective');
  });
  it('maps the day phases', () => {
    expect(pickScreen(pub({ phase: 'morning' }), priv('civilian'))).toBe('morning');
    expect(pickScreen(pub({ phase: 'discussion' }), priv('civilian'))).toBe('discussion');
    expect(pickScreen(pub({ phase: 'voting' }), priv('civilian'))).toBe('vote');
    expect(pickScreen(pub({ phase: 'runoff' }), priv('civilian'))).toBe('vote');
    expect(pickScreen(pub({ phase: 'elimination' }), priv('civilian'))).toBe('elimination');
  });
  it('shows the dead screen to dead players and the summary to everyone at game over', () => {
    expect(pickScreen(pub({ phase: 'mafia' }), priv('mafia', { alive: false }))).toBe('dead');
    expect(pickScreen(pub({ phase: 'voting' }), priv('civilian', { alive: false }))).toBe('dead');
    expect(pickScreen(pub({ phase: 'gameOver' }), priv('civilian', { alive: false }))).toBe('gameOver');
  });
});
