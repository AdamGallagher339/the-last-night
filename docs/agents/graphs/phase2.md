# Phase 2 graph — features and polish (owner request 2026-11-29)

One session per feature → PR → manager review → merge. Order and pairing chosen so parallel sessions touch different files.

| # | Feature | Main files | Runs with |
|---|---------|-----------|-----------|
| P2.1 | Lobby game settings (night/discussion/vote timers, Mafia count) | `shared/src/engine/{config,distribute,state}.ts`, `server/src/room/Room.ts`, `server/src/lobby/*`, `client/src/components/host/*` | P2.2 |
| P2.2 | Ghost chat for dead players (see all roles, chat with other dead) | `server/src/game/handlers.ts`, `shared/src/engine/views.ts` (private view only), `client/src/player/DeadScreen.tsx` + new `client/src/player/ghost/*` | P2.1 |
| P2.3 | End-of-game "Blackwood Gazette" recap (night-by-night timeline) | `shared/src/engine/{state,advance,night,vote}.ts` (history log), `client/src/host/Summary.tsx`, `client/src/player/GameOverScreen.tsx` | P2.4 |
| P2.4 | Phone polish: uniform vibration on phase change, "your turn" cue, wake lock | `client/src/player/*` (hooks), no server changes | P2.3 |
| P2.5 | Online games survive restarts (Render Key Value / Redis snapshot) | `server/src/room/*`, `server/src/game/GameService.ts`, `render.yaml` | alone |

```mermaid
flowchart LR
  P21["P2.1 lobby settings"] --> ENG["engine config / state"]
  P23["P2.3 recap"] --> ENG
  P22["P2.2 ghost chat"] --> VIEWS["private views + player UI"]
  P24["P2.4 phone polish"] --> VIEWS
  P25["P2.5 persistence"] --> SRV["server rooms + GameService"]
  ENG --> SRV
```

Shared rules for every Phase 2 session: privacy tests for every new socket event or view field (the TV never gets secrets before game over); keep additions to shared files (`shared/src/events.ts`, `views.ts`, `docs/DECISIONS.md`, `TODO.md`) small and appended, to keep merges trivial; run typecheck + `npm test` + `npm run e2e` once before the PR; never touch another running session's main files listed above.
