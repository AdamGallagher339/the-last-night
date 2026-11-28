# Stage 8 plan (ponytail) — final QA and delivery

## Decisions
- Casebook lives in `GameState.casebook` (server/engine state, never in the public view). Each investigation appends `{night, targetId, targetName, kind, text}`. Exposed only as `GamePrivateView.detective.casebook`, for the Detective only, alive or dead, until and including game over (it is their own data).
- Phone: "Casebook" button next to "My role" (Detective only) plus the day screens show a compact casebook; no new socket event, so the privacy seam is unchanged.
- `distribute()` default RNG = `crypto.getRandomValues` (uniform float from 53 random bits), works in Node 20 and shared tests; injectable RNG stays.
- QA matrix is automated in `e2e/qa-*.spec.ts` (Chromium + WebKit phone projects) and server/engine tests; TV screenshots at 3 sizes in `e2e/qa-tv.spec.ts`.
- Start scripts: friendly `start.bat`, `start.command` (macOS, executable), `start.sh`; verified from a fresh clone.

## Resolved questions
- Dead Detective keeps casebook: yes (their own information, no leak).
- Casebook persistence across restarts: no (all state in memory, decision #70).

## Next actions (tests first)
1. Failing tests: casebook accumulates over nights, absent from public view and other roles' private views; `distribute` default RNG does not touch `Math.random`.
2. Implement; client casebook UI + tests.
3. QA specs, browser projects, screenshots, fix findings.
4. README, ARCHITECTURE, TESTING_REPORT, start scripts, TODO cleanup, PR.
