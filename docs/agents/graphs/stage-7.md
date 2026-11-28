# Stage 7 graph — administration and reliability

Existing: `server/src/game/GameService.ts` (start, act, setConnected, dispose, commit, schedule — one timer via `Clock`), `shared/src/engine/advance.ts` (`advance`, `isComplete`), `GamePublicView.paused` (typed, unused), `server/src/lobby/handlers.ts` (host events, `host:removePlayer` lobby-only, `host:returnToLobby` gameOver-only), host key auth on `/host`, `client/src/pages/Host.tsx`, `client/src/host/SceneDirector.tsx`, `client/src/audio/AudioControls.tsx` (bottom-right).

```mermaid
flowchart LR
  subgraph hostui["TV (public)"]
    MENU["AdminMenu: discreet icon + Esc/A key"]
    PAUSE["Paused overlay"]
  end
  subgraph server
    HE["host:pause, resume, restartPhase, skipCinematic, advancePhase, cancelAction, removePlayer, endGame, restartGame"]
    GS["GameService: pause/resume (freeze remaining ms), restartPhase, forceAdvance, endGame"]
    ENG["engine: removePlayer (silent death + win check), restartPhase, endGame"]
    REC["recovery: timer guard, error boundary, socket reconnect"]
  end
  MENU -->|"host socket only"| HE --> GS --> ENG
  GS -->|"publicView.paused, endsAt"| PAUSE
  REC --> GS
```

Hub: `GameService`. Privacy rule: admin events and their results are public — nothing in the admin panel may reveal roles or night actions (e.g. "cancel unresponsive action" must not say whose action).
