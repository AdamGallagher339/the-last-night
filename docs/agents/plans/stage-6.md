# Stage 6 plan — audio and polish

## Summary
Audio lives in `client/src/audio/` and is host/TV only. `AudioHost` (mounted once in `Host.tsx`, before `SceneDirector`) subscribes to `onSceneEnter`, maps `scene id + step` through the pure `cues.ts` to a bed (looping, crossfaded) and an optional sting, and drives the `AudioEngine`. The engine owns the Web Audio graph: `voices → music|sfx bus → master → destination`. Every sound is synthesised in `audio/synth/*` (no files, no licences). Polish fixes the four findings in `docs/agents/graphs/stage-6.md`, plus a screenshot sweep.

## Decisions (logged in DECISIONS.md)
- Phones stay silent: a sound on a phone could reveal role/night activity and the party is in one room anyway.
- Synth only; no CC0 files, so `ASSETS.md` just records "none, synthesised".
- Engine never throws and never gates the game: no `AudioContext`, blocked autoplay or a failed `resume()` leave it silent. Stings are skipped while the context is suspended (they would play late otherwise); beds are rebuilt for the current scene on resume.
- Gain curve: bus gain = volume², defaults master .7 / music .6 / sfx .8 with per-bus trims, so the default is quiet. Mute zeroes the master bus only (volumes keep their value).
- Countdown ticks/bell are driven from the public view (`endsAt`, phase), not from `onSceneEnter`, because a scene event carries no time.
- Scene cross-fade becomes sequential (`AnimatePresence mode="wait"`): the outgoing scene fades fully out before the next fades in. Backgrounds go through black for a beat; accepted over a layered rewrite.
- Lobby layout is a pure `HostLobbyScreen` (props only) so it can be rendered without a socket for the screenshot review.
- Short phases lengthened: morning 8→11 s, elimination 8→10 s (headline and vote results were judged cut off).

## Resolved questions
- Where do audio controls go? Own component (`AudioControls`) pinned bottom-right, outside Stage 7's future admin menu.
- Autoplay: one click on "Enable sound" resumes the context; `M` toggles mute.

## Tests first
`cues.test.ts` (scene→cue, countdown cue), `settings.test.ts` (defaults, clamp, corrupt JSON, storage throwing), `engine.test.ts` (mock AudioContext: bus gain math, mute, crossfade, stop all, suspended stings skipped, unsupported env), `AudioControls.test.tsx`, `SceneDirector` sequential fade test, dead-player discussion copy, `JoinPanel` URL never splits the code, `sceneFor` beats for the new phase lengths.

## Next actions
tests (red) → settings/cues/engine → synth voices → AudioHost + controls → wiring → polish fixes → preview harness screenshots (throwaway, not committed) → fixes → e2e → docs → PR.
