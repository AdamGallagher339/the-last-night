# Pre-recorded "Lily" narrator graph

Owner choices (2026-11-29): a 1920s-fitting narrator — "clean but old-fashioned" (no crackle/filter; refined British/transatlantic accent, slow theatrical pace), voice **Kokoro `bf_lily`**, speed ~0.85 (the approved sample: `voice-samples/narrator-Lily.wav`, script in `.agent-tmp/voice-samples.mjs`). Also: the narrator is silent on the Render site (online mode has no Kokoro; the browser-voice fallback did not speak there, although `speechSynthesis` itself works in that browser).

Existing: `client/src/host/narration/{narrationFor,Narrator,kokoroClient,pickVoice}.ts`, `client/src/audio/{engine,AudioHost,AudioControls,settings}.ts`, `server/src/tts/*` (live Kokoro, laptop only), `shared/src/narration.ts` (`KOKORO_VOICES`, default voice), `render.yaml` (online, TTS off).

```mermaid
flowchart LR
  NF["narrationFor (screen text, unchanged)"] --> SP["spokenFor(scene, view, mode): lines written for the ear"]
  SP --> NAR["Narrator"]
  GEN["scripts/render-narration.mjs: Kokoro bf_lily, speed 0.85 → compressed clips"] --> CLIPS["client/public/narration/<hash>.(ogg|mp3) + manifest.json"]
  CLIPS --> NAR
  NAR -->|"static line → clip"| ENG["AudioEngine.playNarration"]
  NAR -->|"name line, laptop → live Kokoro bf_lily"| TTS["/api/tts"]
  NAR -->|"name line, online → name-free spoken variant clip"| ENG
  NAR -->|"last resort"| WS["browser voice (bug: silent online — find and fix)"]
```
