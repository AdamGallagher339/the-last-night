import { describe, expect, it } from 'vitest';
import { assertNoSecrets } from './assertNoSecrets';

describe('assertNoSecrets', () => {
  it('passes plain public data', () => {
    expect(() => assertNoSecrets({ code: 'ABCDEF', players: [{ id: 'p1', name: 'Al', connected: true }] })).not.toThrow();
  });
  it('catches forbidden keys, token-like values and known secrets, nested', () => {
    expect(() => assertNoSecrets({ a: { role: 'mafia' } })).toThrow(/forbidden key/);
    expect(() => assertNoSecrets({ x: 'ab'.repeat(32) })).toThrow(/token/);
    expect(() => assertNoSecrets({ msg: 'hi hunter2' }, ['hunter2'])).toThrow(/known secret/);
  });
});
