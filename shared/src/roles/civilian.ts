import type { RoleDefinition } from './types';

export const civilian = {
  id: 'civilian',
  team: 'town',
  name: 'Civilian',
  objective: 'Survive, and help the town vote out every Mafia member.',
  ability: 'You have no night ability. Your voice and your vote are your weapons.',
  instructions: 'Sleep through the night. By day, listen, accuse and vote.',
  nightAction: 'none',
} as const satisfies RoleDefinition;
