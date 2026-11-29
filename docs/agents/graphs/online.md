# Online hosting graph

Owner request (2026-11-29): run the game on a free online host (chosen: Render free web service) as well as the laptop. Laptop mode must keep working exactly as today (loopback host key, single room, Kokoro).

Existing: `server/src/config.ts` (PORT/HOST/PUBLIC_HOST), `server/src/hostKey.ts` + `/api/host-key` (loopback only) + `/host` namespace middleware, `server/src/room/RoomManager.ts` (`ensureActive` — one active room), `server/src/lobby/handlers.ts` (host events use the active room), `server/src/tts/*` (Kokoro), client host key fetch (`client/src/hooks/useSocket.ts`, `pages/Host.tsx`).

```mermaid
flowchart LR
  CFG["config: mode = local | online (TLN_MODE, or RENDER env); PUBLIC_URL / RENDER_EXTERNAL_URL"]
  subgraph online["online mode"]
    CREATE["POST /api/rooms → new room + room host token (rate-limited, room cap)"]
    HT["host socket auth: room code + room host token"]
    MULTI["RoomManager: many rooms, each host bound to its own room"]
    EXPIRE["idle room expiry"]
    NOTTS["Kokoro off → browser voice"]
  end
  subgraph local["local mode (unchanged)"]
    LOOP["/api/host-key loopback only, one active room, Kokoro on"]
  end
  CFG --> online & local
  HOSTUI["/host page"] -->|"online: create or resume room (token in localStorage)"| CREATE
  HOSTUI -->|"local"| LOOP
  RY["render.yaml: build + start + health check"] --> CFG
```

Privacy rules are unchanged: host sockets still only receive public views; a room's host token never reaches players or other rooms.
