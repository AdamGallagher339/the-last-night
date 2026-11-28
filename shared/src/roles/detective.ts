import type { RoleDefinition } from './types';

export const detective = {
  id: 'detective',
  team: 'town',
  name: 'Detective',
  objective: 'Find the Mafia and have the town vote them out.',
  ability: 'Each night you investigate one living player and learn what you can about them.',
  instructions: 'Choose someone to investigate. Share what you learn carefully: the Mafia are listening.',
  nightAction: 'investigate',
} as const satisfies RoleDefinition;
