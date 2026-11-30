# TODO

All eight stages are built (see `ROADMAP.md`). What is left is the list of real, known limitations. They are mirrored in the README ("Known limitations").

## Needs real hardware (could not be tested here)
- Real phones over real Wi-Fi, including the QR-scan path (only Playwright WebKit/Chromium with iPhone 13 and Pixel 7 profiles were used).
- A real TV at 1080p and 4K (screenshots at 1920x1080 and 3840x2160 were reviewed in a browser only; the new illustrated art has not been seen on a real TV).
- Real speakers: the synthesised sound mix has never been listened to (tests use a mocked `AudioContext`); phones are silent by design.
- Windows firewall / macOS firewall prompts on a clean machine: the steps are documented in the README, not exercised.
- `start.bat` was run from a fresh clone on Windows; `start.command` / `start.sh` were only syntax-checked and not run on macOS.

## Music (original waltzes)
- [x] Five original waltzes (lobby, day, night, Mafia win, Town win), `npm run music:build`, crossfade/loop/fallback, "Now playing" credit, licence and manifest tests.
- [ ] **Listen on real speakers:** the owner liked Midnight on Mulberry Street and The Long Table; the three newer pieces (lobby, day, Town win) are untested by ear. Knobs: `scripts/music/pieces.mjs` (score, tempo, levels).
- [ ] Safari/iOS decoding of the MP3 loops was not tried; Chrome/Edge are the target for the TV.

## Ghost chat (P2.2)
- [x] Ghost view (roles, live night, casebook), `ghost:chat` (dead only, rate limited), "From the other side" phone screen, privacy tests, e2e `qa-ghost.spec.ts`.
- [ ] A player removed by the host mid-game is sent to the join screen (their session is forgotten, as before), so a removed phone is not kept as a ghost; only the view is (tested).
- [ ] Try it with real phones: does the ghost screen scroll comfortably with the keyboard open?

## P2.1 Lobby game settings
- [x] `GameSettings` (shared, validated and clamped), `host:setSettings` (host, lobby only), per-room settings online, engine and Mafia count read them, TV "Game settings" overlay with presets, rules shown in the lobby, timers on the phones' role card.
- [ ] Phones' lobby does not show the chosen rules (only the TV and the role card do); add a line to `PlayerLobby` if the owner wants it.
- [ ] Look at the settings overlay on the real TV (1920x1080 is tested by layout only, not by eye).

## Phone polish (P2.4)
- [x] Uniform vibration on phase changes (living phones, one pattern, toggle), silent turn cue on the acting phone, screen wake lock, hold-to-peek, confirm toasts, "Reconnecting…" banner; tests in `client/src/player/feel/` and `e2e/qa-feel.spec.ts`.
- [ ] Feel it on real phones: is the 70 ms pulse noticeable but not annoying? Does the wake lock hold on iOS Safari 16.4+ and Android Chrome with the screen dimmed? (iOS cannot vibrate at all.)
- [ ] Toasts are optimistic: shown when the action is sent, cleared if the server answers with an error.

## Restart persistence (P2.5)
- [x] `RoomStore` (memory + Redis), snapshots every second when changed, restore on boot with timers from `endsAt`, "The story resumes…" notice, store-down fallback, tests incl. a two-server restart.
- [ ] **Owner:** create the free Key Value on Render and add `REDIS_URL` (README, "Games survive restarts"). Not verified against a real Render Key Value from here.
- [ ] Phones that were mid-action when the server restarted must tap again (nothing is replayed); a phase whose timer ran out while the server was down advances immediately, without a grace period.

## Blackwood Gazette (P2.3)
- [x] `history` log, `summary.history` (also in persisted snapshots), `buildGazette`, TV newspaper + phone recap, privacy tests, e2e `qa-gazette.spec.ts`.
- [ ] Look at the TV Gazette on the real TV: font size, the slow drift speed (`SCROLL_PX_PER_SEC`) and a 20-player, many-night game.
- [ ] Nobody reads the Gazette aloud (no new Lily clips); ask the owner if wanted.

## Optional ideas (owner's call)
- new roles from the spec; games that survive restarts online (free Render Key Value); an s&box version (deferred).

## Known limitations
- All game and room state is in memory: restarting the server loses the game (decision #70). Server restart recovery is covered by unit tests only.
- One game at a time per laptop (online mode runs many rooms in parallel).
- Online (Render free, live at https://the-last-night.onrender.com, deployed by CI after `main` passes): state is in memory so a restart or the ~15 minute idle sleep ends games; Lily's pre-recorded clips are used there (no live Kokoro), so name lines are spoken without the name; abandoned rooms linger until the 2 hour idle expiry; the host link controls the room for anyone who has it.
- Timing side channel: the Mafia turn ends 10 s after every living Mafia confirms (decision #84), so a quick agreement is visible; Doctor and Detective always run their full (equal) length, 30 s unless the host changed it (decisions #29, #99).
- Phone countdowns trust the phone clock.
- Esc/A are not announced to screen readers; ambient audio keeps playing while paused (only cue timing freezes); scene changes pass through black.
- The server runs through `tsx` (no compiled server) so start-up takes a couple of seconds.
- [x] e2e ports: every spec's server port goes through `e2e/support/ports.ts` (`port(base)`, shifted by `E2E_PORT - 3100`) and all spawned servers use `startServer`, which fails at once if the port is busy. Base ports span 3100 to 3851 (3100/3101 webServers, 3102 admin, 3103 host-game, 3104 online-narrator, 32xx-38xx QA), so run two suites at once with `E2E_PORT` values at least 1000 apart (e.g. 3100 and 4100). A stray server on a spec's port gives "Port N is already in use".
- Narrator: Lily (Kokoro `bf_lily`) is the only voice, pre-recorded for every fixed line (decisions #92-93). **Still to hear on real TV speakers**, online and on the laptop. Possible later: start reading the current scene when sound is enabled mid-scene.

## P3 Play again and evening scoreboard
- [x] Scoreboard (wins, points, one superlative per game), `host:playAgain`, `host:newEvening`, TV board in lobby and Gazette screen, compact phone board, persisted with the room, privacy tests, `e2e/qa-scoreboard.spec.ts`.
- [ ] Look at the board on the real TV at 1080p/4K and on real phones (layout is tested at 1920x1080 only).
- [ ] A phone that was only briefly offline when the host presses Play again is dropped and must rejoin; consider a short grace or a confirmation listing who will be dropped.
- [ ] The scoreboard keeps the last 10 highlights and 40 players; a very long evening forgets the oldest superlatives.

## P3.1 optional roles (Bodyguard, Mayor, Jester)
- [x] Three role files + registry, lobby toggles (off by default) with rule text and a too-few-players warning, `watch` phase, weighted votes, Jester ending, ghost/Gazette lines, Lily clips, privacy tests.
- [ ] Try the three roles with real phones: is the two-tap Mayor reveal clear? Does the Bodyguard's extra night turn feel too long with `nightSeconds` at 30 s?
- [ ] The Jester ending art reuses the story-ends skyline; give it its own art if wanted.
- [ ] Phones' lobby does not list the enabled extra roles (only the TV does).
- [ ] No role-specific Detective clues for the new roles (the Jester reads as NOT MAFIA / quiet night).

## P3.5 how to play
- [x] Shared rules content (`shared/src/howto.ts`), TV attract loop + full-screen "How to play", phone rules sheet with role glossary, tests + `e2e/p3-howto.spec.ts` (1280x720, 1920x1080, 3840x2160; phone 360 px).
- [ ] Read the cards on the real TV from the sofa: is 1.5vw body text legible at 3 m, and is 7 s per card enough?
- [ ] With a full 20-guest list the loop hides itself (no spare room); the "How to play" button still works.
- [ ] The rules are text only (not narrated by Lily) and English only.

## P3.4 death-scene variety
- [x] Four murder cinematics (alley, pier, speakeasy, motorcar), two saved and two quiet morning scenes, seeded by room code + night (no repeat on consecutive nights), reduced-motion stills, `e2e/qa-tv-scenes.spec.ts` (all 8 scenes at 1280x720, 1920x1080, 3840x2160 via the dev-only `client/art-preview.html`), screenshots in `docs/testing/tv/scenes/`.
- [ ] Watch each cinematic on the real TV with Lily's murder sting: the beat of every scene is at 2.7 s, the sting at 3.0 s.
- [ ] The headline cards (murder, elimination) could use the same variety; the morning headline still sits on the misty street.

## P3.3 character portraits
- [x] 14 original SVG portraits, join-flow picker (swipeable), lobby change, server allow-list, persistence, TV chips/votes/WANTED elimination/Gazette/scoreboard, phone lists, privacy tests, `e2e/portraits.spec.ts`, 20-guest TV fit test.
- [ ] Look at the portraits on a real TV and real phones (art was checked in screenshots at 1280x720 only by eye).
- [ ] More portraits (only 14, so a table of 15+ must share some); a custom-drawn or photo avatar is out of scope.
- [ ] The final Gazette column shows portraits only in the roster, not inside the story text.
- [ ] The join form cannot tell which portraits are free before joining; the server deals a free one if the player skips the picker.
