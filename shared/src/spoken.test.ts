import { describe, expect, it } from 'vitest';
import { STATIC_NARRATION_LINES, clipKey, NAME_FREE_LINES, SPOKEN, STATIC_SPOKEN_LINES } from './index';

describe('clipKey', () => {
  it('is stable and depends on voice, speed and text', () => {
    const a = clipKey('bf_lily', 0.85, 'Hello.');
    expect(clipKey('bf_lily', 0.85, 'Hello.')).toBe(a);
    expect(a).toMatch(/^[0-9a-f]{16}$/);
    expect(new Set([a, clipKey('bf_emma', 0.85, 'Hello.'), clipKey('bf_lily', 0.9, 'Hello.'), clipKey('bf_lily', 0.85, 'Hello!')]).size).toBe(4);
  });
});

describe('spoken lines', () => {
  it('has a spoken version for every static screen line, written for the ear', () => {
    for (const line of STATIC_NARRATION_LINES) expect(SPOKEN[line], line).toBeTruthy();
    expect(SPOKEN['1927. The town of Blackwood was once a peaceful place.']).toMatch(/^Nineteen twenty-seven\./);
    for (const s of Object.values(SPOKEN)) expect(s).not.toMatch(/^[A-Z ,.!']{12,}$/); // no SHOUTING
  });

  it('lists every recordable line once: static spoken plus the name-free variants', () => {
    expect(new Set(STATIC_SPOKEN_LINES).size).toBe(STATIC_SPOKEN_LINES.length);
    for (const s of [...Object.values(SPOKEN), ...Object.values(NAME_FREE_LINES)]) expect(STATIC_SPOKEN_LINES).toContain(s);
    expect(STATIC_SPOKEN_LINES).toContain('One of our own was found dead this morning.');
  });
});
