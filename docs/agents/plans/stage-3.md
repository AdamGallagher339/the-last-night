# Stage 3 plan — game engine

## Summary
Pure engine in `shared/src/engine` (immutable-in-effect: every function clones state, no I/O, no timers) + `server/src/game` (`GameService` with injectable `Clock`, socket handlers). Hubs: `GameState` and `GameService`; privacy seam is `engine/views.ts`.

## Decisions (logged in DECISIONS.md #27–#38)
- Roles: one file each in `shared/src/roles`, registry derives `RoleId`; only four registered.
- Mafia may NOT target Mafia. A pick change resets only the picker's own confirmation; the kill locks when all living Mafia confirmed the same target.
- Doctor/Detective phases always run their full timer (no early end on action), so a dead role is indistinguishable on the TV. The Mafia phase ends early on lock. Flag: `END_EARLY_ON_ACTION`.
- Detective result is delivered immediately on investigate (it uses the already-locked kill + protection) and stays in the private view until next nightfall.
- `resolution` is an instantaneous step (0 s); the state never rests there.
- Win is checked when leaving `morning` and `elimination` (so the death is announced first), then `gameOver` with summary.
- Runoff: voters = all living; candidates = tied players; nobody may vote for themselves.
- Public view hides ballots until a round closes; during voting only "who has voted" is public.
- Dead players: public view + own role only.
- Start blocked while any lobby player is disconnected (`disconnected-players`).
- `host:returnToLobby` only at gameOver; emits `game:closed`, unlocks the room, same players stay.

## Tests first
shared: distribute, registry, night/clues/vote/win/views, phase machine. server: GameService with fake clock; socket integration (town win, mafia win, secrecy); start rule; return to lobby.

## Next actions
tests (red) → engine → service → handlers/transport → docs → PR.
