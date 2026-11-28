import type { RoleDefinition } from './types';

export const mafia = {
  id: 'mafia',
  team: 'mafia',
  name: 'Mafia',
  objective: 'Eliminate the town until the Mafia are as many as everyone else.',
  ability: 'Each night the Mafia secretly agree on one victim. You know your fellow Mafia and may whisper to them.',
  instructions: 'Discuss in the Mafia chat, pick the same victim as your allies and confirm. If you cannot agree before the clock runs out, nobody dies.',
  nightAction: 'kill',
} as const satisfies RoleDefinition;
