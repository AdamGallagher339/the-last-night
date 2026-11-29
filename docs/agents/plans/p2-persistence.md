# P2.5 plan: online games survive restarts

## Summary
Online rooms and games live only in memory (decision #70). We add an optional store (Redis-compatible, e.g. Render Key Value). A `Persistence` loop snapshots each room once a second when it changed, and on boot restores rooms and games before the server listens. Laptop mode and "no `REDIS_URL`" keep today's behaviour exactly.

## Decisions made
- `RoomStore` interface (`save/loadAll/delete/close`), `MemoryRoomStore` (tests, fake) and `RedisRoomStore` over `ioredis` (MIT; dev tests use `ioredis-mock`, MIT).
- Snapshot = room (code, status, locked, settings, host-token **hash**, players with id/name/token **hash**) + full `GameState`. Plain tokens never leave memory. `Room` keeps hashes and checks `sha256(given)`.
- Change detection by diffing the JSON each tick (1 s), so any future room/engine field (P2.1 settings, P2.3 history) is saved with no extra hooks. Idle rooms are re-saved every ttl/4 so the TTL never lapses under a live room. TTL = idle expiry (2 h).
- Restore: rooms re-created with all players disconnected; `GameService` takes an `initialState`, re-arms its timer from `endsAt` (past deadline fires at once through the normal `advance`); paused games stay paused. Phones resume by token, host by code + host token, as before. Host gets a one-off `game:notice` "The story resumes…".
- Store failures never throw: log once (and once on recovery), keep running in memory. Boot restore has a 5 s timeout. SIGTERM flushes.
- `render.yaml`: free Key Value block shipped commented out (a free workspace allows one; auto-creating it on the owner's existing blueprint could break their deploy). README documents the dashboard steps.

## Open questions
- None blocking. Whether Render's free Key Value is wiped is the owner's to know; README says it may be.

## Loose ends
- P2.1 changes `Room.settings`; snapshot copies `settings` generically so it merges cleanly.

## Next actions
1. Failing tests: `RoomStore` round-trip, snapshot/restore, token hashing, timers, fallback, server restart integration.
2. Implement `persist/*`, `Room` hashing + snapshot, `GameService` restore, wiring, `index.ts`.
3. Docs: README, DECISIONS, TODO, PRIVACY_AUDIT, ASSETS/licence log. Merge main, typecheck, test, e2e, PR.
