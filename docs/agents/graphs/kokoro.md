# Kokoro narrator graph

Owner feedback (2026-11-28): the browser narrator "sounds like AI". Chosen fix: Kokoro-82M (Apache-2.0, open weights) via the `kokoro-js` npm package, run on the laptop server.

Existing: `client/src/host/narration/{narrationFor,Narrator,pickVoice,speech}.ts` (Web Speech narrator, settings in the audio panel, music ducking), `server/src/app.ts` (Express, `/api/*`), host-key auth (`/api/host-key` loopback only).

```mermaid
flowchart LR
  NF["narrationFor → lines"] --> NAR["Narrator (client)"]
  NAR -->|"GET /api/tts?voice&text (host key)"| API["server tts route"]
  API --> CACHE["disk cache .cache/tts/<voice>/<hash>.wav"]
  API --> KOK["KokoroEngine (kokoro-js, CPU, lazy load)"]
  KOK --> MODEL["model files (first run download, cached)"]
  WARM["warm-up: pre-render fixed lines at start"] --> KOK
  NAR -->|"fallback when 503 / not ready"| WS["Web Speech voice"]
  NAR --> AUD["AudioEngine: play WAV on a narrator bus, duck music"]
```

Privacy: the server only synthesises text the host sends; only the host (host key) can call the route, and the text is the public narration.
