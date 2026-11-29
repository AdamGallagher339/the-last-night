# Roadmap

Each stage is one session → one PR → manager review → merge. Details per stage in `docs/SPEC.md` ("Stages").

| Stage | Title | Model | Status |
|-------|-------|-------|--------|
| 1 | Foundation: monorepo, server, sockets, LAN URL, theme, routes | Sonnet | done (#1) |
| 2 | Lobby: QR, room code, join, names, reconnect tokens, 5–20 limit | Sonnet | done (#2) |
| 3 | Game engine: roles, modes, night phases, timers, chat, resolution, votes, wins | Sonnet | done (#3) |
| 4 | Player mobile UI: reveal, role screens, chat, vote, spectator | Sonnet | done (#4) |
| 5 | Host cinematics: all 13 scenes, death sequence | Sonnet | done (#5) |
| 6 | Audio and polish: Web Audio engine, volume controls, transitions | Sonnet | done (#6) |
| 7 | Admin and reliability: admin panel, pause/skip/restart, recovery, privacy audit | Sonnet | done (#7) |
| 8 | Final QA: full test matrix, README, start scripts, testing report | Sonnet + Opus review | done (#8) |

## Phase 2 — features and polish

Plan and file ownership: `docs/agents/graphs/phase2.md`.

| # | Feature | Status |
|---|---------|--------|
| P2.1 | Lobby game settings (timers, Mafia count) | done (#24) |
| P2.2 | Ghost chat for dead players | done (#23) |
| P2.3 | End-of-game Blackwood Gazette recap | done (#27) |
| P2.4 | Phone polish (vibration, turn cue, wake lock) | done (#25) |
| P2.5 | Online games survive restarts | done (#26; optional Redis store, off until enabled in Render) |

Phase 2 verified together on 2026-11-29: typecheck, all unit suites and 39/39 e2e on the combined main.

## Phase 3 — more game

| # | Feature | Status |
|---|---------|--------|
| P3.1 | Optional roles: Bodyguard, Mayor, Jester | done (#29) |
| P3.2 | Play again + evening scoreboard | done (#28) |
| P3.3 | 1920s character portraits for players | done |
| P3.4 | Death-scene variety (several murder cinematics, saved/quiet variants) | in progress |
| P3.5 | How-to-play: TV attract loop in the lobby + phone rules sheet | in progress |

File ownership: P3.3 owns the join flow, lobby player lists and `PlayerChip`; P3.4 owns `client/src/host/DeathCinematic.tsx`, `client/src/host/scenes/Murder.tsx` and new art under `client/src/host/art/`; P3.5 owns new `client/src/host/howto/*` and `client/src/player/howto/*`, adding only a button to the lobbies.
