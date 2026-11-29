# P2.3 plan — the Blackwood Gazette recap

## Summary
The engine keeps an append-only `history` (night, day, removal and end-game events). It reaches views only through `summary.history` at game over. A pure builder (`shared/src/engine/gazette.ts`) turns summary + winner into masthead, headline and one text item per night/day; the TV (`client/src/host/gazette/*`) and phones render that one structure, so wording cannot diverge.

## Decisions (logged as #105)
- `GameState.history: HistoryEvent[]` (one appended field; types live in `engine/history.ts` to keep `state.ts` edits to one line each).
  - `night`: recorded by `resolveNight` — night number, Mafia's locked target (or null), Doctor's protection, Detective result, morning outcome.
  - `day`: recorded when voting closes into `elimination` — closed `VoteRound`s and the eliminated id (or null).
  - `removed`: host removal of a living player. `ended`: host ended the game early.
- Win is not an event: it is `winner`; the headline reads it. No-winner ending gets a neutral headline.
- Detective item uses the stored result text; the Mafia target and Doctor guard are shown only in the recap (game over).
- TV: roles list and recap both on the Summary; recap on the left as a scrolling column that auto-scrolls slowly when it overflows (pauses on hover/ reduced motion), "Return to lobby" fixed at the bottom. Phones: same items, compact, scrollable.
- No new Lily clips (scene narration unchanged; the Summary is not narrated).

## Tests first
- `engine/history.test.ts`: kill, save, quiet night, detective result, tie→runoff→elimination, tie after runoff (none), removal, endGame.
- `engine/gazette.test.ts`: text from fixtures.
- `views`: history absent before game over (engine) and `assertNoSecrets` across a full game (server).
- Client: Gazette render tests. Playwright `e2e/gazette.spec.ts`.
