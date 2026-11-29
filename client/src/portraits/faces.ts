/** id → portrait lookup for lists that carry player ids but not portraits (scoreboard rows, the Gazette roster). */
export type Faces = Record<string, string>;

export const facesOf = (players: readonly { id: string; portrait: string }[]): Faces => Object.fromEntries(players.map((p) => [p.id, p.portrait]));
