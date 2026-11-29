# P3.1 — Optional roles: Bodyguard, Mayor, Jester

Goal: three extra roles, each an opt-in lobby toggle (off by default). With all toggles off the game is byte-for-byte the classic game.

## Design (decisions, also logged in `docs/DECISIONS.md`)

| Topic | Decision |
| --- | --- |
| Registry | `bodyguard.ts`, `mayor.ts`, `jester.ts` in `shared/src/roles/`, registered in `registry.ts`. `Team` gains `'neutral'` (Jester). New `Winner = 'town' \| 'mafia' \| 'jester'`. |
| Settings | `GameSettings` gains booleans `bodyguard`, `mayor`, `jester` (default false). Public: they say a role is *in the deck*, never who holds it. One validator (`parseSettingsPatch`) accepts booleans only. |
| Distribution | Extras are taken from the civilian pool. Valid only if at least **1 civilian** remains (5 players: 1 extra, 6: 2, 7+: all 3 with defaults). The server refuses `startGame` otherwise; the TV panel shows the same message live. A fixed Mafia count is clamped below parity of the players who are not the Jester. |
| Bodyguard | Own always-present night phase `watch` (after `detective`), fixed length = `nightSeconds`, runs the full timer whether or not a Bodyguard lives, never ends early. TV shows a generic "THE TOWN SLEEPS..." scene (no role text). Bodyguard guards one *other* living player. |
| Night precedence | Victim = Mafia's locked target. (1) Doctor protects victim → saved (the Bodyguard does not die either: "saves both"). (2) else Bodyguard guards victim → the Bodyguard dies instead, victim lives — unless the Doctor protected the Bodyguard, then nobody dies (`saved`). (3) else victim dies. The morning shows an ordinary death; the TV cannot tell a guard death from a kill. |
| Mayor | `mayor:reveal`, once, living Mayor only, during `discussion`/`voting`/`runoff`. Public (`revealedMayorId` on the public view; TV banner). From then on their ballot weighs 2 in every tally. Before revealing they are a plain townsperson. Weight applies at tally time. A tied tally still goes to a runoff; a still-tied runoff still ends with nobody. |
| Jester | Wins alone if eliminated by a day vote (not by night kill, not by host removal). Game ends when the elimination scene ends. Jester counts as neither Mafia nor town for parity: Mafia win when living Mafia ≥ living non-Mafia non-Jester; Town wins when no Mafia live. |
| TV | Role-blind. Settings (toggles) and Mayor reveal are public by design; nothing else. Jester victory is a game-over scene (roles are public then). |
| Ghosts / Gazette | Ghost roles list shows names (already generic), `tonight.guardingId` added. Gazette narrates guard sacrifice, Mayor reveal, Jester win. |
| Narration | New static spoken lines (`THE TOWN SLEEPS...`, Jester ending) in `SPOKEN`; clips re-rendered. |

## Steps (TDD, each failing test first)

1. shared: roles + registry, settings booleans, `roleCounts`/`rolesFit`, win parity with Jester, vote weights, night `watch` phase + resolution table, jester ending, mayor reveal, views, ghost, history, gazette.
2. server: events/handlers for `bodyguard:guard` and `mayor:reveal`, `Room.start` validity, privacy audit for all new fields, toggles-off ≡ classic replay.
3. client: settings panel toggles with rule text, role cards, Bodyguard panel, Mayor reveal button, TV `watch` scene, Mayor banner, Jester ending, ghost/Gazette views.
4. docs: CLAUDE.md rule, DECISIONS, PRIVACY_AUDIT, README, TODO; narration render; e2e.

Not done / out of scope: more roles, per-player-count auto balancing of extras, role-specific TV text.
