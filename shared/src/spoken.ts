import { STATIC_NARRATION_LINES } from './narration';

/**
 * What the narrator SAYS for each fixed screen line: written for the ear and the period (years spelled out,
 * "..." pauses, sentence case). The screen text stays as `narrationFor` returns it.
 */
export const SPOKEN: Record<string, string> = {
  '1927. The town of Blackwood was once a peaceful place.': 'Nineteen twenty-seven. The town of Blackwood was once a peaceful place...',
  'Behind its quiet streets and beautiful storefronts, something sinister has taken hold.': 'But behind its quiet streets, and its beautiful storefronts... something sinister has taken hold.',
  'Whispers of corruption have spread through the town.': 'Whispers of corruption... have spread through the town.',
  'Someone among you is not who they claim to be.': 'Someone among you... is not who they claim to be.',
  'THE TOWN IS FALLING ASLEEP...': 'The town is falling asleep...',
  'EVERYONE CLOSE YOUR EYES.': 'Everyone... close your eyes.',
  'THE MAFIA ARE DECIDING...': 'In the shadows... the Mafia are deciding.',
  'THE DOCTOR IS MAKING THEIR ROUNDS...': 'The doctor is making their rounds...',
  'THE DETECTIVE IS INVESTIGATING...': 'The detective is investigating...',
  'THE TOWN SLEEPS...': 'The town sleeps...',
  'THE SUN RISES OVER BLACKWOOD...': 'The sun rises over Blackwood...',
  'THE TOWN HAS AWAKENED TO TERRIBLE NEWS.': 'The town has awakened to terrible news.',
  'LAST NIGHT, SOMEONE WAS TARGETED...': 'Last night... someone was targeted.',
  '...BUT THE TOWN HAS BEEN SPARED.': 'But the town has been spared.',
  'The night passed in unusual silence.': 'The night passed... in unusual silence.',
  'THE TOWN IS AWAKE.': 'The town is awake.',
  'THE TOWN HAS SPOKEN.': 'The town has spoken.',
  'No one has enough votes.': 'No one has enough votes.',
  'A TIE. VOTE AGAIN.': 'A tie. Vote again.',
  'CAST YOUR VOTES.': 'Cast your votes.',
  'The town has made its choice.': 'The town has made its choice.',
  'NO ONE WAS ELIMINATED.': 'No one was eliminated.',
  'THE TOWN HAS WON.': 'The town has won.',
  'The Mafia have been rooted out of Blackwood.': 'The Mafia... have been rooted out of Blackwood.',
  'THE MAFIA HAS TAKEN BLACKWOOD.': 'The Mafia has taken Blackwood.',
  'By dawn, no one was left to stop them.': 'By dawn... no one was left to stop them.',
  'THE JESTER HAS WON.': 'The jester... has won.',
  'The town was made a fool of.': 'And the town... was made a fool of.',
  'The story ends here.': 'The story ends here...',
};

/** Online the narrator never says a player name (clips are recorded once); the TV still shows it. */
export const NAME_FREE_LINES = {
  found: 'One of our own was found dead this morning.',
  eliminated: 'One of our own has been eliminated.',
  mostVotes: 'One among us has the most votes.',
  tie: 'The vote is tied.',
  runoff: 'Look to the screen, and choose between them.',
} as const;

/** Every spoken line that needs no player name (static lines plus the online name-free variants), unique. Rendered to clips. */
export const STATIC_SPOKEN_LINES: readonly string[] = [
  ...new Set([...STATIC_NARRATION_LINES.map((l) => SPOKEN[l]!), ...Object.values(NAME_FREE_LINES)]),
];

/**
 * Key of a recorded clip: a short synchronous hash of voice, speed and text. Synchronous and dependency-free so the
 * render script (Node) and the browser agree, even on a plain-http LAN page where `crypto.subtle` is missing.
 */
export function clipKey(voice: string, speed: number, text: string): string {
  const input = `${voice}|${speed}|${text}`;
  let a = 0x811c9dc5;
  let b = 0x9747b28c;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193) >>> 0;
    b = Math.imul(b ^ c, 0x85ebca6b) >>> 0;
    b = (b ^ (b >>> 13)) >>> 0;
  }
  return a.toString(16).padStart(8, '0') + b.toString(16).padStart(8, '0');
}
