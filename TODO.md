# TODO

All eight stages are built (see `ROADMAP.md`). What is left is the list of real, known limitations. They are mirrored in the README ("Known limitations").

## Needs real hardware (could not be tested here)
- Real phones over real Wi-Fi, including the QR-scan path (only Playwright WebKit/Chromium with iPhone 13 and Pixel 7 profiles were used).
- A real TV at 1080p and 4K (screenshots at 1920x1080 and 3840x2160 were reviewed in a browser only; the new illustrated art has not been seen on a real TV).
- Real speakers: the synthesised sound mix has never been listened to (tests use a mocked `AudioContext`); phones are silent by design.
- Windows firewall / macOS firewall prompts on a clean machine: the steps are documented in the README, not exercised.
- `start.bat` was run from a fresh clone on Windows; `start.command` / `start.sh` were only syntax-checked and not run on macOS.

## Music (1920s records and waltzes)
- [x] Public-domain records (4) and three original waltzes, `npm run music:build`, crossfade/loop/fallback, "Now playing" credit, licence and manifest tests.
- [ ] **Listen on real speakers:** nobody has heard the waltzes or the loop seams yet (built and checked with a mocked `AudioContext`, spectrograms and level meters only). The owner may want different loop sections, mixes or more records; `scripts/music/records.json` (start/nominal per record) and `scripts/music/pieces.mjs` (score, levels) are the knobs.
- [ ] No tango (nothing with machine-readable public-domain rights was found); more records can be added to `records.json` if they pass the rule in `docs/ASSETS.md`.
- [ ] Safari/iOS decoding of the MP3 loops was not tried; Chrome/Edge are the target for the TV.

## Known limitations
- All game and room state is in memory: restarting the server loses the game (decision #70). Server restart recovery is covered by unit tests only.
- One game at a time per laptop (online mode runs many rooms in parallel).
- Online (Render free): state is in memory so a restart or the ~15 minute idle sleep ends games; Kokoro is off there (browser voice); not yet deployed or checked on a real Render account (the owner creates it, README section "Play online"); abandoned rooms linger until the 2 hour idle expiry; the host link controls the room for anyone who has it.
- Timing side channel: the Mafia phase ends early when the kill locks (decision #29 explains why Doctor and Detective do not).
- Phone countdowns trust the phone clock.
- Esc/A are not announced to screen readers; ambient audio keeps playing while paused (only cue timing freezes); scene changes pass through black.
- The server runs through `tsx` (no compiled server) so start-up takes a couple of seconds.
- Playwright uses port 3100 (plus 32xx-37xx for the QA specs): concurrent `npm run e2e` runs in two worktrees collide.
- Narrator (decisions #77-83, #92-93): **verify on the real Render site that the browser-voice fallback is now audible** (the cause was reproduced with a Chrome-like fake, not in the owner's Chrome) and that Lily's recordings sound right on the TV speakers. Older note: Kokoro voice not yet heard by the owner on real hardware (the browser voice is the fallback); voice choice depends on the voices installed on the host laptop. Possible later: start reading the current scene when sound is enabled mid-scene.
