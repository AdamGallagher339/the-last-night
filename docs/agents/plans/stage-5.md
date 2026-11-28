# Stage 5 plan — host cinematic experience

## Summary
The TV renders only `game:public`. `useHostGame` holds the latest view; `SceneDirector` maps `(view, now)` to a scene via the pure `sceneFor()` and cross-fades scenes with Framer Motion. Every scene is one small file in `client/src/host/scenes/`, built from shared layers in `client/src/host/layers/`. Hub: `sceneFor` (all timing + mapping in one pure, unit-tested function).

## Decisions (logged in DECISIONS.md)
- Sub-steps inside a phase (intro lines, nightfall text, sunrise → death cinematic → headline, vote results → elimination name) derive from `endsAt` and `PHASE_SECONDS`, not local timers, so a reloaded TV resumes in the right place.
- `resolution` never rests, so the "town sleeping" scene is its fallback backdrop (and the lobby/unknown fallback).
- Vote results reveal lives in the first seconds of `elimination` (and of `runoff` for a tie): the engine publishes a closed round only then.
- gameOver has no `endsAt`: the ending cinematic runs on a local timer, then the summary (roles allowed) + "Return to lobby".
- Night scenes ignore who is alive; the public view has no role data, and the summary renders only when `phase === 'gameOver'` even if a view carried one.
- Audio seam: `sceneEvents` emitter (`onSceneEnter(cb)` → unsubscribe), fired when the scene id changes. No audio UI.
- TV sizes use `vw` so text scales with the screen (body ≈ 2.3vw, headlines 6–10vw).
- Client tests: jsdom + Testing Library, config in `client/vitest.config.ts`.

## Resolved questions
- Morning (8 s) and elimination (8 s) are short for a cinematic + headline; shared `PHASE_SECONDS` is out of scope here, so timings are compressed and flagged in TODO.md for Stage 6/7 to tune.

## Tests first
`sceneFor.test.ts` (phase → scene, sub-steps), `SceneDirector.test.tsx` (names, outcomes, no summary before gameOver, no role words), `useHostGame.test.tsx`, `sceneEvents.test.ts`, Playwright `e2e/host-game.spec.ts`.

## Next actions
tests (red) → sceneFor/events/hook → layers → scenes → director → Host.tsx wiring → e2e → docs → PR.
