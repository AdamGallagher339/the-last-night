# Stage 3 graph — game engine

Builds on: `server/src/room/Room.ts` (`RoomHooks.onStart` extension point, `players`, `settings.difficulty`), `server/src/lobby/handlers.ts` (broadcast pattern, namespace permissions), `server/src/testing/assertNoSecrets.ts`, `shared/src/events.ts`, `shared/src/views.ts`, `shared/src/lobby.ts` (`LOBBY` limits).

```mermaid
flowchart TB
  subgraph shared_engine["shared/src (pure, no I/O)"]
    REG["roles/registry.ts"]
    RM["roles/mafia.ts"]
    RD["roles/detective.ts"]
    RDOC["roles/doctor.ts"]
    RC["roles/civilian.ts"]
    DIST["engine/distribute.ts: max(1, floor(n/4)) mafia, 1 det, 1 doc"]
    STATE["engine/state.ts: GameState, phases"]
    NIGHT["engine/night.ts: resolveNight"]
    CLUE["engine/clues.ts: normal + difficult clue priority"]
    VOTE["engine/vote.ts: tally, runoff, abstain"]
    WIN["engine/win.ts"]
    VIEWS["engine/views.ts: publicView, privateView(playerId)"]
  end
  subgraph server_game["server/src/game"]
    SVC["GameService: owns GameState + timers"]
    CLK["Clock (injectable, fake in tests)"]
    H["handlers.ts: mafia:chat, mafia:pick, mafia:confirm, doctor:protect, detective:investigate, vote:cast"]
  end
  REG --> RM & RD & RDOC & RC
  DIST --> REG
  STATE --> NIGHT & VOTE & WIN
  NIGHT --> CLUE
  SVC -->|"applies actions, advances phases"| STATE
  SVC --> CLK
  H -->|"validated actions"| SVC
  SVC -->|"publicView → host + all players"| VIEWS
  SVC -->|"privateView → one socket each"| VIEWS
  ROOM["Room.onStart"] --> SVC
  DIST --> SVC
```

Hubs: `GameState` (every rule reads it) and `GameService` (the only thing with timers and sockets). Privacy seam: `views.ts` — the host and the public channel only ever get `publicView`; each player socket gets its own `privateView`.
