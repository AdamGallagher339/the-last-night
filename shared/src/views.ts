/** Stubs, extended by later stages. PublicView goes to everyone incl. the TV; PrivateView to one player only. */
export interface PublicView {
  phase: 'lobby';
}

export interface PrivateView {
  playerId: string;
}
