/** What a role is. Behaviour lives in the engine, keyed by `nightAction`; text lives here, one file per role. */
export type Team = 'mafia' | 'town' | 'neutral';
/** Who can win a game: a team that can win, or the Jester alone. */
export type Winner = 'town' | 'mafia' | 'jester';
export type NightActionKind = 'kill' | 'protect' | 'investigate' | 'guard' | 'none';
/** A once-per-game daytime ability. */
export type DayActionKind = 'reveal';

export interface RoleDefinition {
  id: string;
  team: Team;
  name: string;
  objective: string;
  ability: string;
  instructions: string;
  nightAction: NightActionKind;
  dayAction?: DayActionKind;
}
