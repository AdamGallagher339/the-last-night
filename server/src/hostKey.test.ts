import { describe, expect, it } from 'vitest';
import { createHostKey, isLoopback, keysMatch } from './hostKey';

describe('hostKey', () => {
  it('generates 32-byte hex keys, or uses the HOST_KEY override', () => {
    expect(createHostKey({})).toMatch(/^[0-9a-f]{64}$/);
    expect(createHostKey({})).not.toBe(createHostKey({}));
    expect(createHostKey({ HOST_KEY: 'my-key' })).toBe('my-key');
  });
  it('recognises only loopback addresses', () => {
    for (const a of ['127.0.0.1', '::1', '::ffff:127.0.0.1']) expect(isLoopback(a)).toBe(true);
    for (const a of ['192.168.1.20', '10.0.0.5', '::ffff:192.168.1.20', '', undefined]) expect(isLoopback(a)).toBe(false);
  });
  it('compares keys without accepting wrong types or lengths', () => {
    expect(keysMatch('abc', 'abc')).toBe(true);
    expect(keysMatch('abc', 'abd')).toBe(false);
    expect(keysMatch('abc', 'abcd')).toBe(false);
    expect(keysMatch(undefined, 'abc')).toBe(false);
    expect(keysMatch(5, 'abc')).toBe(false);
  });
});
