const FEMALE = /\b(sonia|libby|maisie|aria|jenny|michelle|hazel|susan|zira|samantha|karen|moira|tessa|fiona|victoria|serena|female)\b/i;
const NATURAL = /natural|neural|online/i;

export const englishVoices = (voices: readonly SpeechSynthesisVoice[]): SpeechSynthesisVoice[] =>
  voices.filter((v) => /^en([-_]|$)/i.test(v.lang));

function rank(v: SpeechSynthesisVoice): number {
  const lang = v.lang.replace('_', '-').toLowerCase();
  return (FEMALE.test(v.name) ? 100 : 0) + (NATURAL.test(v.name) ? 50 : 0) + (lang === 'en-gb' ? 10 : lang === 'en-us' ? 5 : 0);
}

/** Best English female voice available: natural/neural first, then en-GB, then en-US; any English voice as a last resort. */
export function pickVoice(voices: readonly SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  let best: SpeechSynthesisVoice | null = null;
  let bestRank = -1;
  for (const v of englishVoices(voices)) {
    const r = rank(v) - (/\bmale\b/i.test(v.name) && !/female/i.test(v.name) ? 1000 : 0);
    if (r > bestRank) [best, bestRank] = [v, r];
  }
  return best;
}
