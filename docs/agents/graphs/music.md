# 1920s music graph

Owner request (2026-11-29): Godfather-style music. The film score is copyrighted, so instead: (a) real 1920s recordings that are public domain, for the lobby and daytime ("speakeasy gramophone"), and (b) original "mob waltz" pieces (minor key, mandolin/accordion feel, slow 3/4) for night and the endings.

Existing: `client/src/audio/engine.ts` (master → music / sfx / narrator buses, ducking under the narrator), `client/src/audio/cues.ts` (scene → bed + sting), `client/src/audio/synth/*` (synthesised beds/stings/music), `client/src/audio/settings.ts` + `AudioControls.tsx` (volumes, mute), `client/public/narration/*` (precedent for shipped audio files), `docs/ASSETS.md`.

```mermaid
flowchart LR
  REC["client/public/music/*.mp3 (public-domain 1920s recordings, trimmed, normalised)"] --> LIB["musicLibrary: manifest with title, performer, year, source URL, licence"]
  WALTZ["original mob-waltz pieces (rendered from code or composed with free samples)"] --> LIB
  LIB --> CUES["cues.ts: scene → track (lobby/day = records, night/endings = waltz, tension beds stay)"]
  CUES --> ENG["AudioEngine music bus: crossfade, loop, duck under Lily"]
  CRED["docs/ASSETS.md + README credits"] --- LIB
```

Licensing rule: a recording is used only if BOTH the recording and the composition are public domain in the US and the UK/EU (recording published ≤ 1925 and composer(s) died before 1956, or explicitly CC0/PD-marked by the source with a clear rationale). Each file's source page and reasoning go in `docs/ASSETS.md`. When in doubt, leave it out.
