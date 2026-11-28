# TODO

## Status
- Stage 1: foundation done (PR open). `[x]` workspaces, shared contract, server (config, lanAddress, /api/info, static+SPA, /host + /player namespaces, device count), client shell + noir theme, Vitest + Playwright, start.bat/start.sh, README dev section.

- Stage 2: lobby done. `[x]` Room/RoomManager, join/resume/duplicate/lock/limits, host events (difficulty, start, remove), `/api/qr`, host TV lobby, phone join + lobby, localStorage resume, `assertNoSecrets` helper, unit + multi-socket + Playwright tests.

- Stage 3: game engine done. `[x]` roles registry (4 roles), `distribute`, pure phase machine + night/clues/vote/win, public/private views, `GameService` + fake clock, socket handlers, start rule (no disconnected lobby players), return to lobby, unit + multi-socket integration tests (town win, mafia win, secrecy).

## Open items
- Stage 4 done (phone UI). Stage 5 (host cinematics) still has to consume `game:public`.
- Stage 4 follow-ups: not verified on physical iOS Safari / Android Chrome (Playwright iPhone 13 emulation on Chromium only); no sound on phones; the Detective result is only visible during their phase; countdowns trust the phone clock.
- Stage 7: admin controls (pause/resume, skip, force-advance, remove player mid-game, restart) — `GameState.paused` is typed and published but unused; engine `advance()` is the force-advance primitive.
- Stage 7: timing side channel — the Mafia phase ends early when the kill locks (decision #29 explains why Doctor/Detective do not).
- Stage 8: random role assignment uses `Math.random` unless an `rng` is injected.
- Stage 7: add a "return to lobby / new room" action (RoomManager can already create rooms).
- Not yet verified on a physical phone over real Wi-Fi (QR scan path); only Playwright contexts.
- Run `npm start` on a real LAN and connect a physical phone (only localhost + Playwright verified in Stage 1).
- Windows firewall prompt: Node may need "allow on private networks" the first time; document in Stage 8 README.
- Client has no unit tests yet (no logic); e2e covers the shell.
- Production runs `tsx` (no compiled server); revisit if startup time matters.
