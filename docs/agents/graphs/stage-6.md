# Stage 6 graph — audio and polish

Existing seams: `client/src/host/sceneEvents.ts` (`onSceneEnter`), `client/src/host/sceneFor.ts` (scene ids + beats), `client/src/host/SceneDirector.tsx` (cross-fades), `client/src/host/scenes/*`, the host lobby (`client/src/pages/Host.tsx` + `components/host/*`), `client/src/player/*`, `shared/src/engine/config.ts` (`PHASE_SECONDS`).

```mermaid
flowchart LR
  subgraph audio["client/src/audio (new)"]
    ENG["AudioEngine: Web Audio graph, master/music/sfx gains"]
    SYN["synth/*: ambience, wind, city, suspense, murder sting, morning, tick, victory, defeat"]
    CUE["cues.ts: scene id/step → cue"]
    SET["settings: volumes + mute in localStorage"]
  end
  subgraph hostui["host UI"]
    SE["sceneEvents.onSceneEnter"]
    DIR["SceneDirector"]
    UNL["Enable sound gate (first click)"]
    VOL["Volume panel (discreet)"]
    LOB["TV lobby layout"]
  end
  SE --> CUE --> ENG
  SYN --> ENG
  SET --> ENG
  UNL -->|"AudioContext.resume()"| ENG
  VOL --> SET
  DIR --> SE
```

Visual findings from the manager's screenshot review (1920×1080 TV, 390×844 phone), to fix here:
1. Scene cross-fades overlap: outgoing and incoming headlines and countdowns are on screen together (e.g. "THE MAFIA ARE DECIDING..." over "EVERYONE CLOSE YOUR EYES" and "0:30"; the murder headline ghosting under "THE TOWN IS AWAKE"). Fade out fully before the next text fades in (e.g. `AnimatePresence mode="wait"` or text-layer sequencing), keeping background layers continuous.
2. TV lobby is undersized: content sits in the top-left ~40 % of a 1920×1080 screen; names, join URL and difficulty hint are too small to read across a room; the join URL wraps mid-code ("6DAYH / D"). Rebalance to fill the 16:9 frame: big QR (≥ 30 vh), huge room code, readable URL that never breaks inside the code, names ≥ 2.4 vw, difficulty clearly visible.
3. Dead player's phone shows "Talk it over. Voting begins soon." — dead players must not participate; show a spectator line instead ("You watch from the shadows…") with the timer.
4. Death cinematic: the attacker silhouette sits half off-screen at the left edge for most of the clip; stage it so the approach reads clearly.
