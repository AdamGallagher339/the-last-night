# Narrator voice graph

Owner request (2026-11-28, while play-testing): "add a female voice reading out the text each time".

Existing seams: `client/src/host/sceneEvents.ts` (`onSceneEnter`), `client/src/host/sceneFor.ts` (scene id + beat), the scene components in `client/src/host/scenes/*` and `client/src/host/Narration.tsx` (the on-screen text), `client/src/audio/*` (engine, buses, `AudioControls`, settings, enable-sound gate).

```mermaid
flowchart LR
  VIEW["GamePublicView (public only)"] --> NF["narrationFor(scene, view): lines[]"]
  SCENE["sceneFor → SceneState"] --> NF
  NF -->|"same strings"| UI["scene components render text"]
  NF --> NAR["Narrator: speechSynthesis queue"]
  SE["onSceneEnter"] --> NAR
  VOICE["pickVoice(voices): female English, prefer natural/en-GB"] --> NAR
  SET["settings: narrator on/off, volume, voice"] --> NAR
  NAR -->|"duck music while speaking"| ENG["AudioEngine music bus"]
  PAUSE["view.paused"] --> NAR
  GATE["Enable sound click"] --> NAR
```

Privacy: the narrator only ever reads `narrationFor` output, which is built from the public view — the same text the TV already shows.
