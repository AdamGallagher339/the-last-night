# Stage 7 plan — administration and reliability

## Summary
The host gets nine admin controls (pause, resume, restart phase, skip cinematic, advance, cancel action, remove player, end game, restart game) behind the host-key-guarded `/host` namespace. Rules live in one pure module, `shared/src/engine/admin.ts`; `GameService` applies them, owns the frozen timer and publishes. The TV gets a discreet `AdminMenu` (icon + `A`/`Esc`) and a paused overlay; phones get the same overlay and frozen countdowns. Reliability: guarded timers/publishes, guarded socket handlers, Express error handler, error boundaries, reconnect banners, stale-token recovery, and a privacy audit with an automated full-game test.

## Decisions (logged in DECISIONS.md #60+)
- **Pause model**: `GameState.pausedAt` (epoch ms) beside `paused`. While paused there is no timer; `endsAt` keeps its value. The public view carries `pausedAt`, and every client clock is `view.paused ? view.pausedAt : now`, so countdowns *and* cinematic beats (which `sceneFor` derives from `endsAt - now`) freeze with no new client state. Resume shifts `endsAt` by the time paused.
- **Actions during pause are rejected** (`paused` error "The story is paused."): a frozen game cannot end a phase, and nobody can act where nobody can see. Simpler and leak-free versus "allowed but cannot end".
- **Admin transitions while paused stay paused**: restart/skip/advance enter the next phase with the full timer, re-frozen at `now`.
- **Double pause / resume when not paused** → `wrong-phase`-style rejection, state untouched.
- **Restart phase** clears that phase's actions (mafia picks/confirmations/chat/lock; doctor protect; detective result; ballots of the vote round) and restarts the timer. Cinematic phases just restart the timer.
- **Skip cinematic** only for intro, nightfall, morning, elimination (engine `advance`); the gameOver ending beat is a client timer (decision #48), so the TV jumps to the summary locally and the server is not involved.
- **Advance** = engine `advance` (night actions follow timeout rules). **Cancel action** = the same but only in mafia/doctor/detective, with one identical public result for all three; nothing says whose action or whether the role lives.
- **Remove player mid-game**: only disconnected players. A living one dies silently (no role reveal, no morning/elimination record), `game:notice` "X has left Blackwood.", then win check (→ gameOver). Their ballots and votes against them are dropped; a Mafia pick/lock tied to them is dropped and the lock recomputed. The Room entry (token) is deleted too.
- **End game** → `gameOver` with `winner: null`, summary (roles) allowed because it is game over; TV shows "The story ends here." then the summary; return to lobby works.
- **Restart game** → `host:restartGame` from any phase: dispose service, reopen room (same players), `game:closed`, fresh lobby view.
- **Notices**: one new public event `game:notice {text}` (host + room) for the departure line. Public text only.
- **Reliability**: `GameService.commit` publishes inside try/catch (state and timer are updated first); the timer callback is guarded and retried; a throwing advance three times ends the game rather than hanging. Every socket handler goes through `guarded()`. `unhandledRejection` / `uncaughtException` are logged, not fatal.
- **Server restart**: state is in memory, so a restart loses the game (documented, not fixed). Phones holding a stale token get `bad-token` → token cleared + "The game was restarted — please join again." The host refetches `/api/host-key` on `unauthorized` and reconnects; it clears its game view on each (re)connect so the new lobby shows.
- **Layout fix**: the sound tray (Enable-sound pill + speaker) moves to the top-right and the admin icon sits beside it, clear of "Begin the Night" at bottom-right.

## Resolved questions
- Should pause freeze TV animation? Beats and countdown freeze via the clock; ambient motion (fog, smoke) keeps moving under the overlay on purpose.
- Where does `A`/`Esc` apply? Window keydown, ignored while typing; `Esc` also closes the menu.

## Tests first
- `shared/src/engine/admin.test.ts`: every admin function and edge (double pause, pause in lobby/gameOver, restart clears per phase, skip allowed/rejected phases, remove living/dead/last mafia → town wins/mid-vote/mafia phase/connected rejected, end game, actions rejected while paused).
- `server/src/game/GameService.admin.test.ts` (fake clock): pause freezes then resume continues with the remaining time; no timer while paused; throwing publish does not stop the game; throwing advance recovers.
- `server/src/game/admin.test.ts` (sockets): each event works for host, is ignored from players, malformed payloads do not crash; remove mid-game; end game then return to lobby; restart game; stale-token resume.
- `server/src/game/privacyAudit.test.ts`: full game with pause, restart phase, remove player, cancel action; `assertNoSecrets` on every host payload.
- Client: `AdminMenu.test.tsx`, `ErrorBoundary.test.tsx`, `sceneFor` paused clock, player countdown frozen, `usePlayerLobby` restarted notice.
- Playwright `e2e/admin.spec.ts`: open the menu, pause/resume visible on TV and a phone, restart game returns everyone to the lobby; layout no-overlap at 1920×1080 and 1280×720.

## Next actions
plan → engine admin tests (red) → engine → GameService tests → service → socket tests → handlers → reliability (guards, Express, process) → client (menu, overlay, frozen clocks, boundary, banners, restart recovery) → privacy audit doc + test → e2e → docs/TODO → PR.
