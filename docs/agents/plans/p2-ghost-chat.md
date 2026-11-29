# P2.2 plan — ghost chat for dead players

## Summary
Dead players become ghosts: in their own private view only they get every role, the live night (Mafia picks/lock/chat, Doctor's protection, Detective's pick/result) and a ghost chat that only dead sockets receive. Hub: `privateView()` (the one place a socket-bound secret is built), so the privacy test is "who has a non-null `ghost` field".

## Decisions (logged as #98 in DECISIONS.md, superseding #34 for ghosts)
- New private-view field `ghost: GhostPrivate | null`, non-null only for a dead player while the game runs (`phase !== gameOver`; at game over everything is public anyway). Living players get `null`; the host never gets a private view at all.
- Ghosts **do** see the live Mafia chat, read-only: `mafia:chat` still requires a living Mafia in the mafia phase, so nothing flows from ghosts to the Mafia. The chat they see is the same bounded history the Mafia have.
- `ghost:chat` is an engine action (`shared/src/engine/ghost.ts`): dead only (`forbidden` for the living), any phase while the game runs, not while paused, same length cap / sanitising / rate limit values as the Mafia chat (`MAFIA_CHAT`), history 100 messages. State: one appended field `ghostChat` on `GameState`. The game state dies with the room's game on return to lobby, so history clears itself.
- Delivery is the existing `publishPrivate` per player: only a dead player's view contains ghost chat, so living players, the Mafia and the TV cannot receive it. The TV public view is untouched.
- "Tonight" panel appears only in night phases (`nightfall`, `mafia`, `doctor`, `detective`, `resolution`).
- Removed mid-game: `removePlayerFromGame` marks a player dead, so their view becomes a ghost view. The existing server code then forgets their session token and sends them to the join screen (decision on removal), so a removed phone is not kept as a ghost; the engine/service view is covered by a test. A merely disconnected dead player gets the ghost view back on reconnect (`onPlayerAttached` publishes `privateView`).

## Resolved questions
- Ghost chat to ghosts already dead at the time? Yes, the whole history is in the view, so a newly dead player catches up.
- Roles list contains the ghost's own entry too (a "who's who" of everyone).

## Tests first
- `shared/src/engine/ghost.test.ts`: view contents, living get null, chat rules (living rejected, dead accepted in any phase, cap, rate limit, pause), game over/ removed player.
- `server/src/game/ghost.test.ts` (sockets): host stream passes `assertNoSecrets` and never receives a `ghost:chat` payload; every living player's private views have `ghost: null` and never contain the ghost text; ghosts receive it; living `ghost:chat` rejected; reconnect restores; return to lobby clears.
- Client: `ghost/ghost.test.tsx`; `screens.test.ts` unchanged (dead stays `dead`).
- Playwright `e2e/ghost-chat.spec.ts`: 6 phones, vote kills one, ghost screen shows roles + chat, second death, two ghosts chat, living phone shows none.

## Next actions
tests (red) → engine + views + events → server wiring → phone UI (`client/src/player/ghost/*`) → e2e → PRIVACY_AUDIT, DECISIONS, README, TODO → PR.
