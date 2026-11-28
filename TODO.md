# TODO

## Status
- Stage 1: foundation done (PR open). `[x]` workspaces, shared contract, server (config, lanAddress, /api/info, static+SPA, /host + /player namespaces, device count), client shell + noir theme, Vitest + Playwright, start.bat/start.sh, README dev section.

- Stage 2: lobby done. `[x]` Room/RoomManager, join/resume/duplicate/lock/limits, host events (difficulty, start, remove), `/api/qr`, host TV lobby, phone join + lobby, localStorage resume, `assertNoSecrets` helper, unit + multi-socket + Playwright tests.

## Open items
- Stage 3: `Room.start()` counts only connected players but the map may hold disconnected ones. Decide whether disconnected lobby players get roles; plan: block start while anyone in the lobby is disconnected (host removes them first).
- Stage 3: set `RoomHooks.onStart` (server/src/room/Room.ts) to create the engine; `host:startGame` currently only locks the lobby and sets status `starting`.
- Stage 7: add a "return to lobby / new room" action (RoomManager can already create rooms).
- Not yet verified on a physical phone over real Wi-Fi (QR scan path); only Playwright contexts.
- Run `npm start` on a real LAN and connect a physical phone (only localhost + Playwright verified in Stage 1).
- Windows firewall prompt: Node may need "allow on private networks" the first time; document in Stage 8 README.
- Client has no unit tests yet (no logic); e2e covers the shell.
- Production runs `tsx` (no compiled server); revisit if startup time matters.
