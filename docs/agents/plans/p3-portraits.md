# P3.3 plan: 1920s character portraits

## Summary
Every player picks a role-neutral 1920s portrait (14 original SVG townsfolk) when joining and may change it in the lobby until the game starts. It shows beside their name on the TV (lobby, player chips, votes, elimination "WANTED" frame, Gazette, scoreboard) and on phones (lists, vote picker, ghost view).

## Decisions made
- Portrait ids are a fixed allow-list in `shared/src/portraits.ts` (`flapper`, `newsboy`, …). The id is a public, player-chosen cosmetic: it is never derived from the role and the role system never reads it.
- `lobby:join` takes an optional `portrait`; invalid ids are rejected (`bad-request`), a missing one gets the first free portrait after a random start. Duplicates are allowed (new `lobby:setPortrait`, lobby only, validated), the picker pre-selects the next free one.
- Stored on `Player`, copied into the engine `GamePlayer`, `PublicPlayer`, `LobbyPlayerView`, the game-over summary and `JoinedPayload`. Persisted in the snapshot (optional field; old snapshots and old game states get a free portrait on restore).
- Art is one React component per portrait, 100x120 viewBox, shared noir palette, split over a few small files; a `Portrait` component renders by id and falls back to a neutral silhouette for unknown ids.
- Elimination uses a sepia newspaper "WANTED"-style frame around the portrait, showing only the name.

## Open questions
- None blocking.

## Loose ends
- P3.4 owns `DeathCinematic`/`Murder`; P3.5 adds a lobby button. Lobby edits kept minimal.

## Next actions
1. Failing tests: shared allow-list/next-free, Room join/setPortrait/persistence, privacy, client.
2. Implement shared, server, persistence.
3. Art, phone UI, TV UI, e2e + fit test, docs, merge main, PR.
