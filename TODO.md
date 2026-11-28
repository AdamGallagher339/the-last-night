# TODO

## Status
- Stage 1: foundation done (PR open). `[x]` workspaces, shared contract, server (config, lanAddress, /api/info, static+SPA, /host + /player namespaces, device count), client shell + noir theme, Vitest + Playwright, start.bat/start.sh, README dev section.

- Stage 2: lobby done. `[x]` Room/RoomManager, join/resume/duplicate/lock/limits, host events (difficulty, start, remove), `/api/qr`, host TV lobby, phone join + lobby, localStorage resume, `assertNoSecrets` helper, unit + multi-socket + Playwright tests.

- Stage 3: game engine done. `[x]` roles registry (4 roles), `distribute`, pure phase machine + night/clues/vote/win, public/private views, `GameService` + fake clock, socket handlers, start rule (no disconnected lobby players), return to lobby, unit + multi-socket integration tests (town win, mafia win, secrecy).

- Stage 5: host cinematics done. `[x]` `useHostGame`, `sceneFor` + `SceneDirector` (13 scenes, Framer cross-fades, parallax/fog/smoke/lamp layers), `DeathCinematic`, vote results reveal, gameOver summary + return to lobby, `onSceneEnter` audio seam, reduced-motion support, Vitest + Playwright.

## Open items
- Stage 6: audio and polish done. `[x]` synthesised Web Audio engine + cues, enable-sound gate, volume panel, four visual findings, loading states, screenshot sweep.
- Stage 6 follow-ups: sound not heard on real hardware (tests use a mocked AudioContext), so the mix needs a listen on the TV; scene changes pass through black; phones silent by design; screenshot sweep was Chromium only.
- Stage 7: host admin menu (pause/skip) is not built; the scene director has no pause handling yet (`view.paused` is ignored).
- Stage 5 not yet reviewed on a real TV / 4K; sizes use vw so should scale.
- Playwright shares port 3100 across worktrees: concurrent `npm run e2e` runs collide (EADDRINUSE).
- Stage 4 done (phone UI). Stage 5 (host cinematics) is in PR #5.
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
