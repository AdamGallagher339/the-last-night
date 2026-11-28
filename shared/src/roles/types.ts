/** What a role is. Behaviour lives in the engine, keyed by `nightAction`; text lives here, one file per role. */
export type Team = 'mafia' | 'town';
export type NightActionKind = 'kill' | 'protect' | 'investigate' | 'none';

export interface RoleDefinition {
  id: string;
  team: Team;
  name: string;
  objective: string;
  ability: string;
  instructions: string;
  nightAction: NightActionKind;
}
