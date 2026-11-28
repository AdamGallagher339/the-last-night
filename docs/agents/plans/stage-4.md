# Stage 4 plan — player mobile UI

## Summary
Phone UI lives in `client/src/player/**`; state in `hooks/usePlayerGame.ts` (subscribes to `game:public`, `game:private`, `game:closed`, `error`). `pages/Join.tsx` shows the Stage 2 lobby until a game starts, then `PlayerGame`, a phase router. The existing `components/player/*` lobby files move to `player/lobby/`.

## Decisions (logged in DECISIONS.md #39+)
- Screen choice is a pure function of (`GamePublicView`, `GamePrivateView`) in `player/screens.ts` (`pickScreen`), unit-tested; components are dumb.
- Every alive player who is not acting sees the *same* `SleepScreen` component (no props, no timer) for nightfall and all night phases, so glancing at a neighbour's phone leaks nothing. Dead players see `DeadScreen` (own device only).
- Role card is rendered only while revealed (never hidden-by-CSS); "My role" button = tap to reveal, tap/auto-hide after 8 s.
- Clock skew: the server sends no timestamp, so countdowns use `endsAt - Date.now()` and accept the phone/laptop clock drift (documented; typical LAN drift is < 1 s, but a badly set phone clock skews the display only, never game rules).
- Doctor taps a player → emitted immediately (changeable); Detective and Vote use select → confirm; Mafia pick + Confirm button per spec.
- Server: `TLN_FAST=<n>` (1 = ×10) divides game timer delays in a wrapper clock; off by default; for e2e only.
- Client tests: Vitest + Testing Library + jsdom via `client/vitest.config.ts` (separate file to avoid clashing with Stage 5).

## Resolved questions
- Does resume restore public state? Yes (`setConnected` republishes) + private view re-sent; verified in e2e reload.
- Are secrets in `game:public`? No; the player UI only reads roles from `game:private` / `summary`.

## Tests first
Vitest: `pickScreen`, `usePlayerGame` (events→state, closed resets), Sleep screen identical across roles, RoleReveal sequence + tap-to-hide, MyRole toggle, Mafia/Doctor/Detective/Vote panels (emit payloads, locked states), results, DeadScreen, GameOver, Countdown. Server: fast-clock wrapper. Playwright `e2e/player-game.spec.ts`: host socket + 5 iPhone-13 contexts, full night + vote.

## Next actions
tests (red) → hook → screens → Join wiring → TLN_FAST → e2e → docs → PR.
