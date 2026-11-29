# Master spec — The Last Night (cinematic 1920s Mafia party game)

This is the owner's brief, condensed into checkable requirements. Where it says "decide", the decision is logged in `docs/DECISIONS.md`.

## Concept
- 1920s fictional American town **Blackwood** (1927), prohibition era, film noir. Mafia infiltrated the town.
- Roles: **Mafia, Detective, Doctor, Civilian** are always dealt. Code is a modular role system; Bodyguard, Mayor and Jester are the first extras, added in P3.1 as opt-in lobby toggles (off by default, decisions #108-113). Serial Killer, Vigilante, Informant may appear later.
- Palette: near-black, charcoal, dark brown, muted gold, deep burgundy, vintage cream, occasional dark red. Art Deco type, film grain, fog, smoke, street lamps. No bright modern colours, no cartoon/childish/generic mobile look. Premium.

## Tech
- Frontend: React + Vite + TypeScript + Tailwind + Framer Motion/CSS animation.
- Backend: Node + Express + Socket.IO. Server is authoritative.
- Free only: QR library, CC0/free-licensed audio, original CSS/SVG art. No paid APIs or services. Document all asset licences.
- Runs from ONE laptop on local Wi-Fi. Detect (or configure) LAN IP; join URL like `http://192.168.1.100:3000/join/ABCD12`; QR code of that URL; short room code alternative. Host and port configurable. No external servers needed for gameplay. Design so an online server could be added later (transport/room abstraction).
- Firewall instructions for Windows and macOS.

## Two interfaces
### Host display (laptop → TV, 16:9, readable across a room)
- Host is NOT a player. It is narrator / game master.
- MUST NEVER receive or display secret roles, Mafia/Detective/Doctor identities, private actions, investigation results, or Mafia chat. Enforce server-side: the host socket never receives secret data.
- Shows: cinematic backgrounds, phase, countdowns, narration, public names, deaths, vote results, transitions, audio.
- Admin panel (discreet menu or keyboard shortcut, still public, never secret info): pause, resume, restart current phase, skip cinematic, force-advance phase, cancel unresponsive action phase, remove disconnected players, end game, restart whole game.

### Player interface (phones: iOS Safari, Android Chrome; no install)
- Join: scan QR → join page → enter name → lobby → name appears on host → wait. Manual room code entry too.
- Lobby shows title, own name, connection status, other players, "host will start the game".
- Cinematic private role reveal ("THE TOWN HAS FALLEN ASLEEP..." → fade → "YOUR ROLE IS..." → role). Each role: distinctive design, objective, ability, instructions. Role re-viewable privately during the game.
- No role info hidden by CSS only — server must never send it to the wrong socket.

## Roles
- **Mafia**: knows fellow Mafia. Private chat among LIVING Mafia during Mafia phase. Collectively choose one victim with a clear select + confirm mechanism. If no agreement by timer → **no kill** (documented). Dead Mafia lose chat + vote.
- **Detective**: investigate one living player per night, private result.
  - NORMAL: "MAFIA" / "NOT MAFIA".
  - DIFFICULT (priority order, deterministic):
    1. Target is the Mafia's chosen victim tonight OR protected by the Doctor tonight → "[NAME] was not alone and you did not want to disturb them."
    2. Else target is Mafia or Doctor → "[NAME] was not home when the detective searched their house."
    3. Else (civilian) → quiet clue, e.g. "[NAME] appeared to have spent a quiet night at home."
  - Clues computed from real night events. Never on TV.
- **Doctor**: protect one living player per night, may self-protect. Protected Mafia target survives. Private confirmation; never told who Mafia targeted.
- **Civilian**: no night action; discuss and vote.

## Role distribution
- 5–20 players; host never counts.
- mafia = max(1, floor(players / 4)); 1 Detective; 1 Doctor; rest Civilian. (5→1/1/1/2, 8→2/1/1/4, 12→3/1/1/7, 20→5/1/1/13.)
- Random, one role each, validate count, configurable/easy to modify. Host can see counts only, never assignments.

## Modes
- NORMAL / DIFFICULT chosen in lobby by host; shown on public lobby screen.

## Game flow (fully automatic)
1. **Lobby**: background, title, QR, code, count, names, difficulty, start (≥5 players). Lock lobby on start.
2. **Intro** narration: "1927. The town of Blackwood was once a peaceful place." / "Behind its quiet streets and beautiful storefronts, something sinister has taken hold." / "Whispers of corruption have spread through the town." / "Someone among you is not who they claim to be."
3. **Nightfall**: "THE TOWN IS FALLING ASLEEP..." → "EVERYONE CLOSE YOUR EYES." + night audio.
4. **Mafia turn** (30s): host "THE MAFIA ARE DECIDING..."; Mafia see each other, chat, select, confirm; lock when final.
5. **Doctor turn** (30s): host "THE DOCTOR IS MAKING THEIR ROUNDS..."
6. **Detective turn** (30s): host "THE DETECTIVE IS INVESTIGATING..."; result private, per mode.
7. **Resolution** on server: Mafia target → Doctor protection → detective result → death or save.
8. **Morning**: "THE SUN RISES OVER BLACKWOOD..." then
   - kill: "THE TOWN HAS AWAKENED TO TERRIBLE NEWS." / "[NAME] WAS FOUND DEAD THIS MORNING."
   - saved: "LAST NIGHT, SOMEONE WAS TARGETED..." / "...BUT THE TOWN HAS BEEN SPARED."
   - no kill otherwise: "The night passed in unusual silence."
   - Death cinematic: shadow figure approaches through a dark alley/empty street, attacks, fade to black. No gore. Reusable for any player. Original SVG/CSS (or free licensed clip).
9. **Discussion** (3 min): "THE TOWN IS AWAKE." countdown. Real-world talk, no voice chat. Dead don't take part.
10. **Public vote**: living players vote on phone; no self-vote; no changing after submit; dead can't vote. Results show who voted for whom + tally, dramatic presentation. Most votes eliminated. Tie → runoff vote between tied players; still tied → no elimination. Timer expiry → missing votes = abstain.
11. **Elimination**: announce name, cinematic, DO NOT reveal role on TV. Eliminated players become spectators: public events only, no secrets of living players, no actions/votes/chat.
12. **Win check** after every night resolution and elimination: Mafia wins if living Mafia ≥ living non-Mafia; Town wins if no Mafia alive. Then stop timers, lock actions, announce winner, cinematic ending, final summary (summary at game end may reveal roles — game is over). Host can return to lobby and play again.

## Cinematic scenes required (host)
Intro, nightfall, town sleeping, Mafia deliberation, Doctor turn, Detective turn, sunrise, murder announcement, discussion, voting, elimination, Town victory, Mafia victory. Fog, smoke, grain, subtle camera motion, dramatic pauses, large text. Every scene driven by real game state.

## Audio
Ambience, night wind, distant city, suspense transitions, murder sting, morning ambience, vote countdown ticks, victory/defeat music. Controls: master, music, SFX, mute. Autoplay-safe: host clicks "enable audio". Free licensed or synthesised (Web Audio) sounds, sources and licences documented.

## Connections
- 5–20 phones at once, live lobby updates, state sync.
- Disconnect keeps identity; reconnect with secure session token restores role and state; no accidental duplicate player; identity can't be hijacked.
- Duplicate names handled; duplicate connections handled; join after start refused (unless reconnecting).
- Disconnected during a night action: phase still ends on timer; reconnect in time → can still act. Host can remove permanently disconnected players (documented policy).

## Security
Server authoritative for roles, Mafia ids, night actions, results, deaths, vote eligibility, win. Unique player ids, secure tokens, room codes, server-side role storage, permission check on every event, duplicate-vote protection, wrong-phase protection, dead-player protection, selection validation, unauthorised-event rejection. Host socket gets public state only. Mafia chat only to living Mafia; Detective result only to Detective; Doctor action only to Doctor.

## Structure
Separate: frontend components, host UI, player UI, state management, server logic, socket layer, role definitions, night resolution, voting, win conditions, cinematic scenes, audio, shared types, utils. No giant components/files. TypeScript. Comments on tricky logic. No placeholder features, no dead buttons, no fake/simulated players, no hardcoded player count.

## Stages (each ends: run, test, fix, regression check, document)
1. Foundation — Vite/React, Node/Express/Socket.IO, LAN connection, theme, host + player routes, multi-device connect.
2. Lobby — host lobby, QR, room code, joining, names, live list, disconnect/reconnect, 5–20 limit.
3. Game engine — roles, modes, night phases, timers, Mafia chat, private actions, resolution, deaths, win.
4. Player mobile UI — role reveal, role-specific screens, Mafia chat, Detective, Doctor, voting, spectator, mobile layouts.
5. Host cinematics — every scene listed above.
6. Audio & polish — music, SFX, animations, type, responsiveness, transitions, loading, volume.
7. Admin & reliability — admin controls, pause/resume, skip, restart, recovery, disconnects, server reconnect, verify TV never exposes roles.
8. Final QA — full matrix (min/max players, both modes, all clue conditions, ties, both wins, disconnect/reconnect, pause/restart, simultaneous phones, mobile + TV) and testing report.

## Final deliverables
Source, assets, README (install, start, laptop→TV, QR joining, firewall + Wi-Fi, architecture, resources + licences, testing report, known limitations). One-click/one-command start script (Windows `.bat` + cross-platform npm script). A non-technical host should be able to: open folder → double-click start → host screen opens → show on TV → players scan → start → play a whole game hands-off.
