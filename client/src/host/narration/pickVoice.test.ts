import { describe, expect, it } from 'vitest';
import { englishVoices, pickVoice } from './pickVoice';

const v = (name: string, lang: string) => ({ name, lang }) as SpeechSynthesisVoice;

describe('pickVoice', () => {
  it('returns null for an empty list or no English voice', () => {
    expect(pickVoice([])).toBeNull();
    expect(pickVoice([v('Hans', 'de-DE')])).toBeNull();
  });
  it('prefers natural female voices over plain ones, then en-GB', () => {
    const list = [v('Microsoft Zira Desktop', 'en-US'), v('Microsoft Aria Online (Natural)', 'en-US'), v('Microsoft Sonia Online (Natural) - English (United Kingdom)', 'en-GB')];
    expect(pickVoice(list)?.name).toContain('Sonia');
    expect(pickVoice(list.slice(0, 2))?.name).toContain('Aria');
  });
  it('en-GB beats en-US among plain female voices', () => {
    expect(pickVoice([v('Samantha', 'en-US'), v('Serena', 'en-GB')])?.name).toBe('Serena');
    expect(pickVoice([v('David', 'en-US'), v('Samantha', 'en-US')])?.name).toBe('Samantha');
  });
  it('accepts "Female" in the name and falls back to any English voice', () => {
    expect(pickVoice([v('Google UK English Male', 'en-GB'), v('Google UK English Female', 'en-GB')])?.name).toContain('Female');
    expect(pickVoice([v('David', 'en-US'), v('Mark', 'en-GB')])?.name).toBe('Mark');
  });
  it('englishVoices filters by language', () => {
    expect(englishVoices([v('a', 'en_US'), v('b', 'fr-FR')]).map((x) => x.name)).toEqual(['a']);
  });
});
