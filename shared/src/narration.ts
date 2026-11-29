/** Display text → what is said. A leading "..." is dropped, an inner one becomes a comma pause, a closing one a full stop.
 * SHOUTING headlines become sentence case; mixed-case lines (which carry names as written) are left alone. */
export function toSpeech(line: string): string {
  const text = line
    .replace(/^\s*\.{3}\s*/, '')
    .replace(/\.{3}\s*$/, '.')
    .replace(/\s*\.{3}\s*/g, ', ');
  if (text !== text.toUpperCase()) return text;
  const lower = text.toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

/** Kokoro female voices offered for the narrator. The server allow-list and the picker both read this. */
export const KOKORO_VOICES = [
  { id: 'bf_lily', label: 'Lily (1920s narrator)' },
  { id: 'bf_emma', label: 'Emma (British, calm)' },
  { id: 'bf_isabella', label: 'Isabella (British, warm)' },
  { id: 'af_heart', label: 'Heart (American, warm)' },
  { id: 'af_bella', label: 'Bella (American, smooth)' },
] as const;

export const DEFAULT_KOKORO_VOICE = 'bf_lily';
/** Slow, theatrical delivery; the owner-approved Lily sample was rendered at this speed. */
export const KOKORO_SPEED = 0.85;
export const TTS_MAX_CHARS = 300;
export const isKokoroVoice = (id: unknown): id is (typeof KOKORO_VOICES)[number]['id'] => KOKORO_VOICES.some((v) => v.id === id);

/** Every narration line that carries no player name (display form). The server pre-renders these. */
export const STATIC_NARRATION_LINES: readonly string[] = [
  '1927. The town of Blackwood was once a peaceful place.',
  'Behind its quiet streets and beautiful storefronts, something sinister has taken hold.',
  'Whispers of corruption have spread through the town.',
  'Someone among you is not who they claim to be.',
  'THE TOWN IS FALLING ASLEEP...',
  'EVERYONE CLOSE YOUR EYES.',
  'THE MAFIA ARE DECIDING...',
  'THE DOCTOR IS MAKING THEIR ROUNDS...',
  'THE DETECTIVE IS INVESTIGATING...',
  'THE SUN RISES OVER BLACKWOOD...',
  'THE TOWN HAS AWAKENED TO TERRIBLE NEWS.',
  'LAST NIGHT, SOMEONE WAS TARGETED...',
  '...BUT THE TOWN HAS BEEN SPARED.',
  'The night passed in unusual silence.',
  'THE TOWN IS AWAKE.',
  'THE TOWN HAS SPOKEN.',
  'No one has enough votes.',
  'A TIE. VOTE AGAIN.',
  'CAST YOUR VOTES.',
  'The town has made its choice.',
  'NO ONE WAS ELIMINATED.',
  'THE TOWN HAS WON.',
  'The Mafia have been rooted out of Blackwood.',
  'THE MAFIA HAS TAKEN BLACKWOOD.',
  'By dawn, no one was left to stop them.',
  'The story ends here.',
];
