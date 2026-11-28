# Stage 4 + 5 graph — player UI and host cinematics (run in parallel)

Server contract (merged in Stage 3, do not change without need): `shared/src/events.ts` (`game:public`, `game:private`, `game:closed`, `mafia:chat|pick|confirm`, `doctor:protect`, `detective:investigate`, `vote:cast`, `host:returnToLobby`), `shared/src/engine/views.ts` (`GamePublicView`, `GamePrivateView`), `shared/src/engine/config.ts` (`PHASE_SECONDS`), `shared/src/roles/*` (role text).

```mermaid
flowchart LR
  subgraph contract["shared (read-only for both)"]
    PV["GamePublicView"]
    PRV["GamePrivateView"]
    EV["events.ts"]
  end
  subgraph s4["Stage 4 owns: client/src/player/**, pages/Join.tsx, hooks/usePlayer*.ts"]
    UPG["usePlayerGame: game:public + game:private"]
    REV["RoleReveal"]
    MAF["MafiaPanel: chat, picks, confirm"]
    DOC["DoctorPanel"]
    DET["DetectivePanel"]
    VOT["VotePanel"]
    SPEC["Spectator / dead screen"]
    PHS["Phase screens: sleep, morning, discussion, results, game over"]
  end
  subgraph s5["Stage 5 owns: client/src/host/**, pages/Host.tsx, hooks/useHost*.ts"]
    UHG["useHostGame: game:public only"]
    DIR["SceneDirector: phase → scene"]
    SC["13 scenes: intro, nightfall, sleeping, mafia, doctor, detective, sunrise, murder, discussion, voting, elimination, town win, mafia win"]
    DEATH["DeathCinematic: SVG alley, shadow figure, fade"]
    CD["Countdown from endsAt"]
  end
  PV --> UPG
  PRV --> UPG
  PV --> UHG
  EV --> UPG
  EV --> UHG
  UPG --> REV & MAF & DOC & DET & VOT & SPEC & PHS
  UHG --> DIR --> SC
  SC --> DEATH
  SC --> CD
```

File ownership keeps the two sessions apart: Stage 4 never edits `client/src/host/**` or `pages/Host.tsx`; Stage 5 never edits `client/src/player/**` or `pages/Join.tsx`. Shared visual primitives already in `client/src/components/` are read-only for both; a session needing a new shared primitive copies it into its own folder.
