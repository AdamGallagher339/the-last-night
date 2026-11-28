# Plan: host narrator voice (ponytail bundle)

Request (play-test, 2026-11-28): "add a female voice reading out the text each time".

## Decisions
- **Web Speech API** (`speechSynthesis`): free, offline-capable, no files shipped. Host/TV only; phones stay silent.
- **One text source**: pure `narrationFor(scene, view): string[]` in `client/src/host/narration/`; scene components render from it and the `Narrator` speaks the same array, so display and voice cannot diverge.
- **Public data only**: `narrationFor` takes `GamePublicView`, so secrets cannot reach the voice. Countdowns, lobby, QR/URL and the end-of-game table are never read.
- **Voice**: `pickVoice` ranks English female voices (natural/neural, then en-GB, then en-US, then any English). Rate 0.9, pitch 0.95 (constants).
- **Gate**: speaks only once the engine is `running` (after "Enable sound"), narrator setting on, not muted (M).
- **Ducking**: engine `duck(on)` lowers the music bus to 35 % while speaking; SFX untouched.
- **Timing**: lines were cut off by short phases: intro 16 to 24 s, morning 11 to 15 s (beats shifted). See DECISIONS.
- **Pause**: `view.paused` calls `speechSynthesis.pause/resume`; no spoken "paused" line (the overlay is static).

## Resolved questions
- Voice list arrives async in Chrome: listen to `voiceschanged`.
- Missing `speechSynthesis` (CI, Playwright): Narrator is inert, nothing throws.

## Next actions (tests first)
1. `narrationFor`, `pickVoice`, `Narrator` tests plus engine duck and settings tests (see them fail).
2. Implement; wire scenes, AudioHost, AudioControls; retune phases.
3. typecheck, `npm test`, `npm run e2e` once; docs; PR.
