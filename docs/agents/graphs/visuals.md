# TV visuals upgrade graph

Owner request (2026-11-29): "better visuals" — chosen: **richer original illustrated art, TV only** (phones unchanged).

Existing: `client/src/host/scenes/*` (Intro, Nightfall, Sleeping, Mafia, Doctor, Detective, NightTurn shell, Sunrise, Murder, Discussion, Voting, Elimination, TownVictory, MafiaVictory, Ending, StoryEnds), `client/src/host/layers/{Frame,Skyline}.tsx`, `client/src/host/DeathCinematic.tsx`, `client/src/host/host.css`, `SceneDirector` (scene id + beat from `sceneFor`, sequential text cross-fades), `narrationFor` (text source — do not change wording), `e2e/qa-tv.spec.ts` (every scene fits at 720p/1080p/4K).

```mermaid
flowchart TB
  subgraph art["client/src/host/art (new, original SVG)"]
    PAL["palette + gradients + filters (grain, bloom, fog turbulence)"]
    CITY["Blackwood skyline: layered depth, lit windows, water tower, el-train, church spire"]
    STREET["street set: wet cobbles, lamp posts with light cones, rain, puddle reflections, vintage car"]
    ALLEY["alley set: brick, fire escapes, steam, single bulb"]
    INT["interiors: speakeasy back room (Mafia), doctor's lantern rounds, detective's office (desk lamp, blinds shadows)"]
    FIG["figures: fedora silhouettes with idle motion, smoke curls"]
    SKY["sky: moon, clouds drifting, dawn gradient, sunrise rays"]
  end
  subgraph scenes["host scenes"]
    S["13+ scenes"]
  end
  PAL --> CITY & STREET & ALLEY & INT & FIG & SKY
  CITY & STREET & ALLEY & INT & FIG & SKY --> S
  S --> DIR["SceneDirector (unchanged contract)"]
```

Constraints: no role or secret info in any scene; night scenes identical whether Doctor/Detective are alive; text readable over art (scrims/vignettes); performance OK on a laptop driving a 4K TV (prefer CSS transforms/opacity, avoid animating SVG filters per frame); `prefers-reduced-motion` respected.
