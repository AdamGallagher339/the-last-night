# Stage 8 graph — final QA and delivery

```mermaid
flowchart LR
  subgraph fixes["Fixes found in manager review"]
    DLOG["Detective casebook: all past results in the Detective's private view"]
    RNG["distribute(): crypto.randomInt instead of Math.random"]
    TODOC["TODO.md cleanup: stale lines"]
  end
  subgraph qa["QA matrix"]
    MAT["e2e/qa-*.spec.ts + engine tests: 5 and 20 players, both modes, every clue, doctor self-save, saved/failed protection, ties + runoff, both wins, disconnect/reconnect, pause, restart"]
    TV["TV 1920x1080 + 1280x720 + 3840x2160 screenshots"]
    PH["phones: iPhone + Pixel descriptors, WebKit + Chromium projects"]
  end
  subgraph docs["Delivery"]
    README["README: install, start, laptop to TV, QR joining, firewall + Wi-Fi, architecture, resources + licences, limitations"]
    REP["docs/TESTING_REPORT.md"]
    START["start.bat / start.sh / start.command verified from a fresh clone"]
  end
  fixes --> MAT
  MAT --> REP
  TV --> REP
  PH --> REP
  REP --> README
  START --> README
```
