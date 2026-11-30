# P3.4 plan: death-scene variety

## Summary
Murder mornings play one of four ~3.5 s cinematics (The Alley, The Pier, The Speakeasy back door, The Motorcar). Saved mornings show one of two scenes (lantern-lit doorway, doctor's bag beside a sleeper), quiet mornings one of two (milk cart at dawn, cat on a fence at sunrise). All original SVG in `client/src/host/art/death/`, same 160x90 viewBox and the same `DeathCinematic` timing contract as before.

## Decisions made
- Selection is a pure function `pickScene(kind, seed, night)` (`art/death/pick.ts`): FNV-1a hash of `seed|kind` picks night 1; each later night steps forward by `1 + hash % (k-1)`, so it never repeats the previous night's pick and needs no stored state. A TV reload shows the same scene. The seed is the room code (passed `Host` -> `SceneDirector` -> `SceneProps.seed`; empty string if absent). Nothing about roles, victims or players enters the function.
- All four murder cinematics land their beat at 77% of the run (2.7 s), so the one `murder` sting delay (3000 ms) in `cues.ts` fits every scene: no per-scene cue needed, and a test pins the impact time.
- Reduced motion: every scene renders a settled still frame (no SMIL, no framer keyframes, no black fade), flagged with `data-still`.
- Perf: transform/opacity only, no SVG filters (existing art guard test covers the new files).

## Open questions
- None.

## Loose ends
- P3.3 may add a portrait to the headline; this work stays inside the cinematic/art files.

## Next actions
1. Failing tests: pick (deterministic, no repeat, spread, role-independence), per-variant render + still, impact timing.
2. Implement pick, helpers, scenes; wire Murder/Director/Host.
3. Extend TV fit e2e to cycle every variant at three sizes; screenshots; docs; merge main; PR.
