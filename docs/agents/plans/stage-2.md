# Stage 2 plan — lobby

## Summary
`Room` (engine-agnostic: players, settings, locked, status, session tokens) + `RoomManager` on the server; Socket.IO lobby handlers on `/host` and `/player`; host TV lobby and phone join/lobby screens; QR served by the server. Hub = `Room`; Stage 3 plugs the engine into the explicit `onStart` hook.

## Decisions (logged in DECISIONS.md #19–#26)
- `shared/src/lobby.ts`: `LOBBY` config (MIN 5, MAX 20, NAME_MAX 16, CODE_LENGTH 6, alphabet without 0/O/1/I/L), and pure `normalizeName` / `normalizeCode` (used by server and by client pre-validation).
- Events: player→server `lobby:join {code,name}`, `lobby:resume {token}`; host→server `host:setDifficulty`, `host:startGame`, `host:removePlayer`. Server→client: `lobby:view` (LobbyPublicView; host + joined players), `lobby:joined` (PlayerSelfView + token; that socket only), `lobby:removed`, `error {code,message}`.
- `Room` knows only a `socketId` string per player (no Socket.IO types). Handlers in `server/src/lobby/handlers.ts` map sockets to players; stale-socket disconnects are ignored if the player has since resumed on another socket.
- Capacity: a disconnected player keeps their slot (host can remove them). `count` = players in room; Start needs 5–20 *connected*.
- Only joined sockets are put in the `players` socket.io room, so un-joined sockets get no lobby data.
- Host namespace is unauthenticated in Stage 2 (host UI lives on the laptop). Risk: someone on the LAN opening `/host` could control the lobby; Stage 7 (admin) adds a host secret. Recorded as an open item.
- QR: server-side `qrcode` (MIT) via `/api/qr?text=` returning SVG (no client bundle weight; works offline).
- `assertNoSecrets(payload, knownSecrets?)` in `server/src/testing/`, rejects secret-ish keys (token, role, mafia, …) and 64-hex strings; reused by later stages.

## Open questions → answers
- Where does the host get the room code? Server creates the active room when a host connects and sends `lobby:view`.
- Join with unknown code → `error {code:'bad-code'}`. After lock → `locked`. Full → `full`. Dup name → `name-taken`.

## Tests first
1. `shared/src/lobby.test.ts`: normalizeName/normalizeCode.
2. `server/src/room/Room.test.ts` + `code.test.ts`: code gen, join/resume/duplicate/lock/limit/remove/start rules.
3. `server/src/lobby/lobby.test.ts` (multi-socket): join 5 + start; 4 refused; 21st refused; resume keeps id; duplicate connection; unknown token; host never gets tokens (`assertNoSecrets`); permissions (player can't call host events); malformed payloads don't crash.
4. `server/src/app.test.ts`: `/api/qr`.
5. `e2e/lobby.spec.ts`: host + 5 phones, Start enables, reload resumes.

## Next actions
tests (red) → shared → Room → handlers → qr → client → e2e → docs/TODO → PR.
