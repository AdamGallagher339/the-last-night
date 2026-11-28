# Stage 2 graph — lobby

Builds on Stage 1 files: `server/src/transport.ts`, `server/src/app.ts`, `shared/src/events.ts`, `shared/src/views.ts`, `client/src/pages/Host.tsx`, `client/src/pages/Join.tsx`, `client/src/hooks/useSocket.ts`.

```mermaid
flowchart LR
  subgraph shared
    EV["events.ts: lobby events"]
    V["views.ts: LobbyPublicView, PlayerSelfView"]
    CFG["config: MIN 5 / MAX 20 players"]
  end
  subgraph server
    RM["RoomManager: create room, room code"]
    ROOM["Room: players map, settings (difficulty), locked flag"]
    SESS["sessions: token → playerId"]
    NAME["name rules: trim, length, unique (case-insensitive)"]
    TR["transport.ts: socket handlers → Room"]
    APIQ["/api/qr?url= (qrcode lib, PNG/SVG)"]
  end
  subgraph client
    HL["Host lobby: QR, code, count, names, difficulty, Start"]
    JF["Join form: code + name"]
    PL["Player lobby: own name, status, others"]
    TOK["localStorage token"]
  end
  RM --> ROOM
  ROOM --> SESS
  ROOM --> NAME
  ROOM --> CFG
  TR --> RM
  TR -->|"host: LobbyPublicView only"| HL
  TR -->|"one socket: PlayerSelfView"| PL
  JF -->|"lobby:join {code,name}"| TR
  TOK -->|"lobby:resume {token}"| TR
  TR -->|"token to that socket only"| TOK
  APIQ --> HL
  EV --> TR
  V --> TR
```

Hub: `Room`. Privacy seam: the transport sends `LobbyPublicView` to the host and to all players, and `PlayerSelfView` (with the token) only to the one socket. Stage 3's engine will plug into `Room`.
