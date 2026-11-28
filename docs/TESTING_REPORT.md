# Testing report (Stage 8)

How each requirement was checked, and what could **not** be checked here. "Phone" specs run twice, once on **WebKit with the iPhone 13 profile** (`phone-webkit`) and once on **Chromium with the Pixel 7 profile** (`phone-chromium`). Each spec boots its own server (own port, own room) and drives real browser contexts; it learns each phone's role by tapping "My role" and moves phases with the host admin socket.

## Totals (final run)

| Suite | Result |
|-------|--------|
| `npm run typecheck` (3 workspaces) | clean |
| `shared` Vitest | 88 passed (5 files) |
| `server` Vitest | 107 passed (17 files) |
| `client` Vitest | 143 passed (21 files) |
| Playwright `desktop` (older specs: lobby, devices, admin, host TV, phone game) | 7 passed |
| Playwright `phone-webkit` (QA matrix) | 9 passed |
| Playwright `phone-chromium` (QA matrix) | 9 passed |
| Playwright `tv` (1280x720, 1920x1080, 3840x2160) | 3 passed |

## Matrix

| Item | How tested | Result |
|------|-----------|--------|
| Role counts 5 / 8 / 12 / 20 at start | `server/src/game/roleCounts.test.ts` (sockets, each player's private view); `shared/src/engine/distribute.test.ts` | pass |
| 5 players and 20 players through real phones (20 contexts), no sideways scroll | `e2e/qa-players.spec.ts` (both phone projects) | pass |
| Role shuffle uses a cryptographically strong RNG | `distribute.test.ts` "default RNG is cryptographically strong" (spies: `getRandomValues` called, `Math.random` not) | pass |
| Normal mode verdict through the phone | `e2e/qa-night.spec.ts` test 1 | pass |
| Difficult mode: "not home", "quiet night", "not alone" (protected), priority overlap (Doctor targeted + protected → "not alone") | `e2e/qa-night.spec.ts` test 2; rules also in `engine.test.ts` "detective" | pass |
| Detective casebook: every past result for the whole game, Detective only, hidden until "My role" | `engine.test.ts` (accumulates, survives death, absent from public view and other roles); `privacyAudit.test.ts`; `role.test.tsx`; `qa-night` (2 and 4 entries; Doctor sees none) | pass |
| Mafia chat reaches teammates | `qa-night` test 1 | pass |
| Mafia unanimity, and disagreement → no kill | `qa-night` test 1 (night 1 disagree, night 2 agree); `engine.test.ts` "mafia" | pass |
| Doctor self-protect; saved shot; failed protection (victim dies, dead screen) | `qa-night` test 1 (nights 1, 3, 2) and test 2 (overlap) | pass |
| Public vote, tie → runoff (only tied players selectable), runoff tie → no elimination | `e2e/qa-day.spec.ts`; `engine.test.ts` "voting" | pass |
| Abstentions (5 of 8 did not vote; public, who-voted-for-whom of closed rounds only) | `qa-day` | pass |
| Elimination shows the name and **no role** on the TV | `qa-day` (TV page body never contains a role word; WebKit asserts that, Chromium also asserts the "has been eliminated" scene text) | pass |
| Town victory end-to-end (phones + TV, roles revealed after) | `e2e/qa-wins.spec.ts` | pass |
| Mafia victory end-to-end (night kill, wrong vote, parity) | `qa-wins` | pass |
| Disconnect mid-night: tab closed, host sees "disconnected", reopening restores role and the Mafia can still act | `e2e/qa-resilience.spec.ts` | pass |
| Duplicate tab replaces the old tab ("another device or tab") | `qa-resilience` | pass |
| Join after start refused | `qa-resilience` (the late phone never gets a seat); lobby locking in `server/src/lobby/lobby.test.ts` | pass |
| Host pause/resume freezes phones, restart game returns players to the lobby | `qa-resilience`; `e2e/admin.spec.ts`; `GameService.admin.test.ts` | pass |
| TV never receives secrets | `privacyAudit.test.ts` (full game incl. admin actions, casebook added); every `qa-*` spec checks TV text for role words; `player-game.spec.ts` | pass |
| TV at 1280x720, 1920x1080, 3840x2160: nothing scrolls, text readable, nothing overlaps | `e2e/qa-tv.spec.ts` (asserts no page scroll, saves 30 JPEGs in `docs/testing/tv/`: lobby, intro, nightfall, Mafia turn, morning, discussion, vote results, elimination, ending, final summary; the 3840x2160 Mafia turn, 1280x720 lobby and vote results and the 4K summary were looked at) | pass after one fix |
| Start path from a fresh clone | `git clone` into a temp folder → `npm ci` → `npm run build` → server → `/host` returned HTTP 200 and the URLs were printed; `start.bat` run from the fresh clone on port 3998 did the same; with Node removed from `PATH` it prints the download link and pauses | pass |

## Bugs found and fixed in this stage

- **Detective result was visible only during its phase** (manager review) → casebook added (decision #72).
- **`Math.random` role shuffle** → crypto RNG (decision #73).
- **TV, Mafia turn at 3840x2160:** the countdown overlapped the middle silhouette's head. Found by looking at the screenshot; headline and countdown lifted (`NightTurn.tsx`, decision #75).
- **TV final summary:** the previous victory scene's text ghosted through the translucent backdrop behind the role list; backdrop made opaque (`Summary.tsx`) and re-checked in a 4K screenshot.
- Test-only races found by WebKit (clicks racing the host's phase advance) were fixed in the QA helpers, not in the app; no app bug was found by the WebKit project.

## Not testable here (stated plainly)

- **Real phones on real Wi-Fi**, including scanning the QR code with a camera. Only emulated iPhone 13 / Pixel 7 profiles in Playwright WebKit and Chromium were used, over localhost.
- **A real TV**: screenshots are from a browser at the three resolutions; colour, overscan and distance readability were not judged.
- **Real speakers / sound quality**: sound is synthesised with Web Audio; tests use a mocked `AudioContext`, so the mix was never heard.
- **Firewall prompts and client-isolation Wi-Fi** on clean machines: the README steps were written, not exercised.
- **macOS**: `start.command` / `start.sh` pass `bash -n` and are executable in git, but were not run on a Mac. `start.bat` was run on Windows only.
- Animations and cross-fades were checked by screenshot at a single moment; the WebKit TV timing of the 5-second elimination beat is not asserted (see `qa-day.spec.ts`).
- A server restart mid-game (state is in memory by design, decision #70).
