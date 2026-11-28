# Stage 1 graph — foundation

```mermaid
flowchart LR
  subgraph shared["shared/ (npm workspace)"]
    T["types: PublicView, PrivateView, events"]
    EV["socket event names + payload types"]
  end
  subgraph server["server/ (Express + Socket.IO)"]
    CFG["config: PORT, HOST, PUBLIC_HOST"]
    IP["lanAddress(): detect LAN IPv4"]
    HTTP["Express app: /api/info, static client"]
    IO["Socket.IO: namespaces /host, /player"]
  end
  subgraph client["client/ (React + Vite + Tailwind)"]
    R["router: /host, /join/:code, /"]
    HOST["HostScreen shell"]
    PLAYER["PlayerScreen shell"]
    THEME["noir theme: tokens, fonts, grain, fog"]
    SOCK["useSocket hook"]
  end
  CFG --> IP
  IP --> HTTP
  HTTP -->|"serves build"| R
  R --> HOST
  R --> PLAYER
  HOST --> SOCK
  PLAYER --> SOCK
  SOCK -->|"connects"| IO
  IO -->|"uses"| EV
  SOCK -->|"uses"| EV
  EV --> T
  THEME --> HOST
  THEME --> PLAYER
  HTTP -->|"/api/info returns joinBaseUrl"| HOST
```

Hubs: the shared event types (both sides depend on them) and the Socket.IO server. Separate `/host` and `/player` namespaces are the base for the privacy rule: secret data is only ever emitted to individual player sockets.
