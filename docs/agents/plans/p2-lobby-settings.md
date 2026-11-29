# P2.1 — Lobby game settings (ponytail plan)

Goal: the host can tune timers and Mafia count in the lobby; the chosen values are public, shown on the lobby, applied at game start, and told to the phones.

## Decisions
1. `GameSettings` lives in `shared/src/settings.ts` (new, small): `familySeconds` 30–120 (60), `nightSeconds` 15–60 (30, used by Doctor **and** Detective so the TV cannot tell them apart), `discussionSeconds` 60–600 (180), `voteSeconds` 30–120 (60, used by voting and runoff), `familySize` `'auto' | 1..9` (auto). The keys avoid the word "mafia" because the privacy helper forbids it in public payloads and settings are public. The 10 s grace after Mafia agreement stays a constant. Difficulty stays on `Room.settings`.
2. `parseSettingsPatch(raw)` is the one validator: plain object only, unknown keys rejected, numbers must be finite and are rounded and clamped to the range, `familySize` is `'auto'` or a number clamped to 1..9. Server and client share it.
3. Mafia count: `resolveMafiaCount(settings, n)` = auto → `max(1, floor(n/4))`; fixed → clamped to `1..max(1, floor((n-1)/2))`. A fixed count that no longer fits (players left, or set before they joined) is **clamped at start, never refused**, so Mafia can never start at or above parity; the lobby view shows the effective number for the current guests.
4. State: `GameState.settings` (copied at `createGame`), read by `enterPhase` and admin `restartPhase` via `phaseSeconds(settings, phase)`; `PHASE_SECONDS` stays the default table and the fixed cinematic phases. `distribute` takes an optional Mafia count.
5. Events: `host:setSettings` (patch payload; an empty patch is accepted and changes nothing). Host namespace only, lobby only (`wrong-phase` otherwise), invalid → `bad-request`. "Reset to defaults" sends the default values. Online each room owns its settings (they live on the `Room`).
6. Visibility: settings are public: `LobbyPublicView.settings` and `GamePublicView.settings`. They are numbers chosen by the host and reveal no roles. The Mafia turn length is already public by timing (#84).
7. UI: "Game settings" panel on the TV lobby: a one-line summary always visible beside Difficulty (what the players will get), and a button that opens an overlay panel with steppers, three presets (Quick game, Standard, Long nights) and Reset. Overlay so the lobby grid at 1280x720 / 1920x1080 / 3840x2160 never overlaps.
8. Phones: the role reveal card gets a "Timers" line: the night turn for Mafia/Doctor/Detective, plus discussion and vote lengths for everyone.
9. The one-line touch in `server/src/game/handlers.ts` (pass `settings` into `GameService`) is unavoidable and kept to one line to stay mergeable with P2.2.

## Resolved questions
- Reject or clamp an out-of-range fixed Mafia count at start? Clamp (decision 3); a game that refuses to start because someone left is worse.
- Same timers for Doctor and Detective? Yes, one `nightSeconds`, per the owner's request.
- Do settings need to be hidden from phones? No.

## Tests first
- shared `settings.test.ts`: defaults, ranges, clamping, rounding, unknown keys, bad types, familySize rules at 5/8/12/20 (auto, fixed, parity guard), presets are valid.
- shared engine: phase `endsAt` uses the game's durations (fake `now`), restart phase too, grace unchanged, roles distribution uses the Mafia count.
- server `Room`/lobby: set + view, host only (player socket cannot), lobby only, rejects unknown keys / bad values, per-room isolation online, persists across `returnToLobby`.
- server game: harness starts with custom settings, phase `endsAt - now` matches, role counts at 5/8/12/20 with fixed counts, parity guard.
- privacy: TV gets settings in lobby/public view, still no secrets (`assertNoSecrets` over the new event paths).
- client: `GameSettingsPanel` steppers, presets, reset, summary text; `RoleReveal` timer line; layout.
- Playwright: host sets discussion 90 s and Mafia 2 at 5 players, starts; TV countdown at discussion and the phones' roles reflect them; lobby overlay panel does not overlap at the three TV sizes.

## Next actions
1. Tests + `shared/src/settings.ts`; engine wiring.
2. `Room`, `host:setSettings`, `GameService` option, `handlers.ts` one-liner.
3. Client: hook, panel, summary, role-card line.
4. e2e + layout.
5. DECISIONS, README, TODO, typecheck, `npm test`, `npm run e2e`, PR.
