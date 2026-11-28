# Architecture

A short tour for someone who wants to understand or extend the game. Requirements are in `SPEC.md`, decisions in `DECISIONS.md`, the privacy review in `PRIVACY_AUDIT.md`.

## The big picture

```
   Phones (React, /join)  ──┐                        ┌── TV (React, /host)
   socket.io  /player       │      one laptop        │   socket.io  /host (needs the host key)
                            ▼                        ▼
                      ┌──────────────────────────────────┐
                      │  server (Node, Express, Socket.IO)│
                      │  RoomManager → Room → GameService │
                      │        shared/ engine (pure)      │
                      └──────────────────────────────────┘
```

Everything runs on the host's laptop. The laptop's browser shows the TV screen; phones on the same Wi-Fi open the join page and talk to the same server. There is no database and no internet service: all state is in memory (a server restart ends the game).

## Workspaces (npm workspaces)

| Workspace | What lives there |
|-----------|------------------|
| `shared/` | The socket contract (`events.ts`), lobby rules, the **game engine** (`engine/*`), the **role registry** (`roles/*`, one file per role: Mafia, Detective, Doctor, Civilian) and the **view builders** (`publicView`, `privateView`). No Node or browser APIs except Web Crypto, so both sides can import it. |
| `server/` | Express (static client, `/api/info`, `/api/qr`, `/api/host-key`), Socket.IO transport, `RoomManager`/`Room` (codes, joining, resume tokens, locking), `GameService` (timers + publishing around the engine), host-key auth, reliability guards. |
| `client/` | React + Vite + Tailwind. `host/` is the TV (scene director, cinematics, audio engine in `audio/`), `player/` is the phone UI, `hooks/` wrap the sockets. |

## Server authority

Clients only *ask*. Every player action (`mafia:pick`, `doctor:protect`, `vote:cast`, …) goes to `submitAction` in the engine, which checks phase, alive status, role permission and target validity and returns either a new state or an error code. The client never decides anything (the buttons it shows come from the server's `options`/`canAct` fields). The engine is pure: it takes a state and a time and returns a new state, with no timers. `GameService` owns the timers, publishes after every change and is the only thing that calls the engine.

## The privacy seam

The one rule that matters most: **the TV socket never receives secrets before game over.** It is enforced in one place:

- `publicView(state)` builds what the TV and every phone may see (names, alive flags, phase, countdown, vote results of closed rounds). It has no roles, picks, protection, results or chat until `gameOver`.
- `privateView(state, playerId)` builds one player's own secrets (their role, Mafia teammates and chat, the Doctor's choice, the Detective's result and **casebook**). It is sent only to that player's socket.
- The `/host` namespace is joined only with a secret host key that the server hands out to loopback (the laptop itself), and the host socket is only ever sent `game:public`, lobby data and notices.

`server/src/game/privacyAudit.test.ts` plays a whole game with every admin action and asserts that nothing secret appears in any host payload. Every new event needs a test like it (see `CLAUDE.md`). The Mafia phase ends early when the kill locks (a known timing side channel, decision #29); Doctor and Detective always run their full timer so the TV cannot tell whether they are alive.

## The engine (`shared/src/engine`)

Phase machine: `intro → nightfall → mafia → doctor → detective → (resolution) → morning → discussion → voting → [runoff] → elimination → nightfall …` until `gameOver`. Files: `advance.ts` (phase transitions and `submitAction`), `night.ts` (Mafia unanimity, chat, Doctor, Detective), `clues.ts` (Normal verdicts, Difficult clues and their priority), `vote.ts` (ballots, ties, runoff), `win.ts`, `admin.ts` (pause, restart phase, skip, remove player, end game), `distribute.ts` (random roles using a cryptographically strong RNG; an RNG can be injected for tests), `config.ts` (every tunable number).

## Transport and rooms

`transport.ts` attaches Socket.IO with two namespaces. `RoomManager` keeps one active room per server, with a 6-character code; phones get a resume token so a reload or a dropped connection restores their seat and private view; a second tab replaces the first. Once a game starts the room is locked. Handlers are wrapped so a bad payload can never crash the server.

## The TV

`useHostGame` feeds `SceneDirector`, which maps the public view to one of the cinematic scenes (`sceneFor`, a pure function) and cross-fades between them. Sound is synthesised with the Web Audio API (no audio files), gated behind an "Enable sound" click because browsers block autoplay.

## Adding an online server later

The pieces are already separated for it: the engine and views are pure and in `shared/`, the server only wires them to sockets, and clients only know the socket contract. To host online you would: (1) deploy `server/` somewhere with HTTPS, (2) replace the loopback-only host key with real host sign-in (for example a one-time link), (3) allow several rooms at once (`RoomManager` already keys rooms by code, but the transport serves only the active one), (4) persist game state outside memory so a restart can recover, and (5) put the QR/join URL on the public hostname via `PUBLIC_HOST`. None of the engine or the clients would need to change.
