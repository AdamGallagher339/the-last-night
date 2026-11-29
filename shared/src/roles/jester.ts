import type { RoleDefinition } from './types';

export const jester = {
  id: 'jester',
  team: 'neutral',
  name: 'Jester',
  objective: 'Get the town to vote you out. If it does, you win alone.',
  ability: 'You have no night ability. You are neither Mafia nor town, and do not count for either side.',
  instructions: 'Act suspicious, but not too suspicious. Being killed in the night does not win; being voted out by day does.',
  nightAction: 'none',
} as const satisfies RoleDefinition;
