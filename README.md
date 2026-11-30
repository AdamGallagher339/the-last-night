<div align="center">

# The Last Night

### *Blackwood, 1927. Someone among you is not who they claim to be.*

A cinematic Mafia party game for 5–20 players. The TV tells the story; every phone holds a secret.

**[▶ Play now: the-last-night.onrender.com/host](https://the-last-night.onrender.com/host)**

[![Players](https://img.shields.io/badge/players-5%E2%80%9320-c9a24a?style=flat-square)](#how-to-play-in-60-seconds)
[![Built with](https://img.shields.io/badge/built%20with-React%20%C2%B7%20TypeScript%20%C2%B7%20Socket.IO-7a1f2b?style=flat-square)](docs/ARCHITECTURE.md)
[![Hosted on](https://img.shields.io/badge/hosted%20on-Render-46e3b7?style=flat-square)](#play-online)
[![Assets](https://img.shields.io/badge/assets-original%20art-f2e8d0?style=flat-square)](docs/ASSETS.md)

<img src="docs/images/lobby.jpg" alt="The Last Night lobby on the hosted site, with six guests waiting" width="900">

</div>

<div align="center">

◆ ◆ ◆

</div>

## How to play in 60 seconds

1. **Open `/host` on the TV.** Go to [the-last-night.onrender.com/host](https://the-last-night.onrender.com/host), or run the game on a laptop (see [below](#play-on-a-laptop-over-wi-fi)). The TV shows a QR code and a room code.
2. **Players scan the QR code** with their phone camera (or type the room code), then enter a name. Up to 20 players; names must be different.
3. **Press Begin the Night** once at least five are in. Phones reveal each secret role privately; the TV narrates the rest.

| Role | Objective | Ability |
|------|-----------|---------|
| **Mafia** | Outnumber the town | Know each other; at night, all living Mafia must agree on one victim |
| **Detective** | Unmask the Mafia | Each night, investigate one living player |
| **Doctor** | Keep the town alive | Each night, protect one player, yourself included |
| **Civilian** | Find the Mafia and vote them out | No night action; talk and vote |
| **Bodyguard** *(optional)* | Protect the town | Each night, guard one other player; if the Mafia strike them, you die instead |
| **Mayor** *(optional)* | Find the Mafia and vote them out | Once, by day, reveal yourself to everyone; your vote then counts double |
| **Jester** *(optional)* | Get voted out | Wins alone if the town votes you out by day; counts for neither side |

**Optional roles.** All three are off by default. In **Game settings** the host can switch each on; it replaces one civilian, and the lobby tells the host when the table is too small (at least one plain civilian must remain: 5 players seat one extra, 6 seat two, 7 or more all three). With the Bodyguard on, every night gets one more turn of the same length as the Doctor's and Detective's, shown on the TV as "The town sleeps..." whether or not the Bodyguard is still alive. If a Doctor protects the same player the Bodyguard guards, nobody dies. The Mayor's reveal is public: the TV shows a plaque and the vote tally shows the ×2. If the Jester is voted out the game ends at once and the Jester wins alone; a Jester killed at night just dies.

**Portraits.** After typing a name, each guest swipes through fourteen 1920s portraits (flapper, newsboy, dock worker, banker, ...) and picks one; if they skip it, they are dealt one nobody else has. Two guests may pick the same look (it is marked "taken"), and anyone can change theirs in the lobby until the game starts. The faces sit beside names on the TV and phones, and the player voted out appears on a sepia "WANTED" bill. A portrait says nothing about a role.

**Normal or Difficult.** The host picks the mode in the lobby. In **Normal** the Detective learns "MAFIA" or "NOT MAFIA". In **Difficult** they get a clue instead, such as "was not alone" or "was not home".

**Timings and game settings.** Out of the box the Mafia have 60 seconds to decide, and their turn ends 10 seconds after they all confirm. The Doctor and Detective each get 30 seconds (always the same length, so the screen never shows who is alive). Discussion lasts 3 minutes. Voting lasts 60 seconds; a tie goes to a runoff, and a second tie eliminates nobody.

The host can change these in the lobby with **Game settings** (next to Difficulty): Mafia turn 30-120 s, Doctor and Detective 15-60 s, discussion 1-10 minutes, voting and runoff 30-120 s, and the number of Mafia (**Auto** is one for every four guests, or a fixed number that is always kept below half the table). There are three presets (**Quick game**, **Standard**, **Long nights**) and a reset. The chosen rules are shown on the lobby, and each phone's role card tells its player how long their turns are. Settings are fixed once the game starts and come back unchanged when the same group plays again.

## Gallery

<table>
<tr>
<td align="center" width="50%"><img src="docs/testing/tv/1920x1080-3-nightfall.jpg" alt="Nightfall"><br><sub>Nightfall: the town falls asleep</sub></td>
<td align="center" width="50%"><img src="docs/testing/tv/1920x1080-4-mafia-turn.jpg" alt="Mafia turn"><br><sub>The Mafia are deciding</sub></td>
</tr>
<tr>
<td align="center" width="50%"><img src="docs/testing/tv/1920x1080-4b-doctor-turn.jpg" alt="Doctor turn"><br><sub>The Doctor makes their rounds</sub></td>
<td align="center" width="50%"><img src="docs/testing/tv/1920x1080-4c-detective-turn.jpg" alt="Detective turn"><br><sub>The Detective is investigating</sub></td>
</tr>
<tr>
<td align="center" width="50%"><img src="docs/testing/tv/1920x1080-5-morning.jpg" alt="Morning"><br><sub>Sunrise over Blackwood</sub></td>
<td align="center" width="50%"><img src="docs/testing/tv/1920x1080-6-discussion.jpg" alt="Discussion"><br><sub>The town is awake</sub></td>
</tr>
<tr>
<td align="center" width="50%"><img src="docs/testing/tv/1920x1080-7-vote-results.jpg" alt="Vote results"><br><sub>The vote</sub></td>
<td align="center" width="50%"><img src="docs/testing/tv/1920x1080-8-elimination.jpg" alt="Elimination"><br><sub>Elimination: the role stays secret on TV</sub></td>
</tr>
<tr>
<td align="center" width="50%"><img src="docs/testing/tv/1920x1080-9-ending.jpg" alt="Ending"><br><sub>The ending</sub></td>
<td align="center" width="50%"><img src="docs/testing/tv/1920x1080-10-summary.jpg" alt="Summary"><br><sub>The final summary reveals every role</sub></td>
</tr>
</table>

## Features

- **Cinematic TV scenes** with original illustrated art (skyline, alleys, interiors, the courthouse), drifting fog and film grain, and large type in Art Deco styling.
- **Lily, a pre-recorded 1920s narrator.** Her lines ship with the game, so she speaks offline and on the online site too.
- **Private phone roles.** Each phone shows only its player's secrets. "My role" brings them back at any time, and the Detective's casebook keeps every result.
- **Server-authoritative secrecy.** The server decides everything. The TV never receives roles, Mafia chat, or private results before the game ends, and a privacy test plays full games to check this.
- **Phone polish.** Every living phone buzzes the same short pulse at each phase change (nightfall, each night turn, morning, discussion, voting, results), so a buzz never reveals whose turn it is; switch it off with "Vibrate on phase changes" (hidden on iPhones, whose Safari cannot vibrate). The phone whose turn it is gets a quiet gold glow and "Your turn"; everyone else keeps the identical "Close your eyes" screen, and phones make no sound. The screen stays awake during a game where the browser allows it, "My role" also works as press-and-hold to peek, and each action shows a short confirmation on that phone only.
- **The Blackwood Gazette.** After the ending, the TV prints a newspaper recap ("The Blackwood Gazette - Final Edition", a headline for the winner, one item per night and day: who the Family came for, the Doctor's guard, the Detective's result, the vote) beside the final role list; it drifts slowly when long and "Return to lobby" stays on screen. Phones show the same recap in a compact scrollable box. Nothing of it leaves the server before the game is over.
- **How to play, built in.** While the lobby waits, the TV leaves a few seconds' quiet and then cycles short illustrated rule cards (secret roles, the night, the day, how it ends, any optional roles you switched on, the current timers, Difficult-mode clues) in the free space beside the guest list; touch anything and they step aside. A **How to play** button on the TV opens them full-screen (Esc closes), and every phone has a **How to play** link in the lobby and under "My role" with the same rules and a glossary of this room's roles only.
- **Ghosts.** Dead players move to "From the other side": they see everyone's role, watch the night as it happens (the Mafia's pick and chat, the Doctor's protection, the Detective's search) and chat with the other dead. The living and the TV never see any of it.
- **Host admin menu** (press **A** or **Esc**): pause, restart phase, skip scene, advance, remove a player, end game, or restart.
- **Reconnects.** A phone that reloads or drops out returns to its seat with its role. A TV reload carries on with the same game.
- **Online or on a laptop.** Play on the free Render site from anywhere, or run it on one laptop over local Wi-Fi.

## Play online

The free site is at **[the-last-night.onrender.com](https://the-last-night.onrender.com)**. Open `/host` on the TV, and players scan the QR code with their phones.

- **Each TV gets its own room**, so several groups can play at once. Each room gets a private host link. On the host screen, press the small **Room** button at the top right, then **Show** or **Copy host link** to open the same game on another screen. Treat the link like a password.
- **It sleeps** after about 15 minutes without visitors. The first visit afterwards takes about a minute to wake it. Open `/host` a few minutes before guests arrive.
- **A restart loses a game in progress, unless you add the free store below.** Games live in memory, and Render restarts the service on redeploys and occasionally on its own.

### Games survive restarts (optional)

Add a free **Key Value** (Redis) store on Render and the server saves every lobby and running game to it about once a second. After a redeploy, a crash or a restart the TV and phones reconnect by themselves, the TV says "The story resumes…", and the night carries on where it stopped. A phase whose timer ran out while the server was down moves on straight away.

1. In the Render dashboard press **New + → Key Value**, give it any name, choose the **Free** plan and the same region as the web service, and press **Create**.
2. Open the new Key Value page and copy its **Internal Key Value URL** (it starts with `redis://`).
3. Open the **the-last-night** web service → **Environment** → **Add Environment Variable**: name `REDIS_URL`, value the URL you copied. Save; Render redeploys.

(Blueprint users can instead uncomment the two marked blocks in `render.yaml`.) Without `REDIS_URL` nothing changes: the game runs in memory exactly as before, and if the store ever goes down the game keeps running and simply stops saving. The free Key Value is small (25 MB, plenty for dozens of games) and Render may wipe it, so treat it as a safety net, not an archive. The store holds the game state (names and roles) but only **hashes** of the session and host links, never the links themselves. The laptop version never uses it.

### Host it yourself

Run your own copy on the free Render plan. No card is needed.

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/AdamGallagher339/the-last-night)

The repository is private, so the person deploying needs access to it. Then in the Render dashboard: **New + → Blueprint**, pick the repository, and **Apply**. Render reads `render.yaml` and creates one free web service. Open `https://<your-service-name>.onrender.com/host` when it says **Live**.

## Play on a laptop over Wi-Fi

One laptop runs the game and shows the story on the TV. Everyone else plays on their phone. You need **Node.js 20 or newer** (the "LTS" installer from [nodejs.org](https://nodejs.org/en/download)), an HDMI cable, and Wi-Fi that the laptop and every phone are all on.

1. **Start it.** Windows: double-click `start.bat`. macOS: double-click `start.command`. Linux: run `./start.sh`. The first start downloads what it needs (one or two minutes); later starts take seconds. A browser window opens on the host screen. Keep the start window open while you play.
2. **Show it on the TV.** Plug in HDMI and pick that input on the TV. On Windows press `Win + P` and choose **Duplicate** or **Second screen only**. On macOS use *System Settings → Displays*. Press **F11** (Windows) or **Ctrl + Cmd + F** (macOS) to go full screen.
3. **Enable sound once.** Browsers block audio until you click **Enable sound** on the host screen.
4. **Players join.** The TV shows a QR code, a room code and an address such as `http://192.168.…:3000`. Players scan or type it on their phones.

<details>
<summary><strong>Troubleshooting and firewall</strong></summary>

- **Phones and laptop must be on the same Wi-Fi.** Mobile data will not reach the laptop. Guest networks and some café, hotel, office or school Wi-Fi block devices from seeing each other (client isolation). Try your home network, or turn on the laptop's mobile hotspot and join the phones to it.
- **Turn off a VPN** on the laptop while you play.
- **Firewall.** Windows: when asked, tick **Private networks** and press *Allow access*. If you cancelled, allow **Node.js JavaScript Runtime** under *Allow an app through Windows Defender Firewall*, and set your Wi-Fi to a **Private** network. macOS: if asked whether node should accept incoming connections, press **Allow**.
- **Wrong address on the TV** (not `192.168.…` or `10.…`): set `PUBLIC_HOST` to the laptop's address, for example `set PUBLIC_HOST=192.168.1.50` on Windows or `PUBLIC_HOST=192.168.1.50 ./start.sh` on macOS and Linux.
- **Port in use.** Another program or game is on port 3000. Close it, or set another port with `PORT`, for example `set PORT=4000` on Windows or `PORT=4000 ./start.sh` elsewhere.
- **`start.bat` says Node.js is missing.** Install it from nodejs.org and run it again, rebooting if needed. If the window closes immediately, run `start.bat` again; it pauses on errors.
- **Phone went blank.** Reopen the join page in the same browser to return to your seat. Joining from a second tab replaces the older one.
- **No narrator voice or sound.** Click **Enable sound**, check the volume, and check the Narrator box in the speaker panel. `TLN_TTS=off` turns off the live Kokoro voice used on the laptop; the browser's own voice is the fallback.
- **Someone left and the game waits.** Open the admin menu and use **Remove player**.

</details>

## Under the hood

Workspaces `shared/` (the pure game engine, role registry and the socket contract), `server/` (Express and Socket.IO, rooms and timers) and `client/` (React, Vite and Tailwind, with the TV and phone UIs). The server is authoritative, and the TV socket only ever receives public state.

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md): how it is built and how to extend it
- [`docs/PRIVACY_AUDIT.md`](docs/PRIVACY_AUDIT.md): the privacy review of what the TV and phones can see
- [`docs/TESTING_REPORT.md`](docs/TESTING_REPORT.md): what was tested, how, and what could not be tested here
- [`docs/SPEC.md`](docs/SPEC.md): the requirements

For contributors, `npm ci`, `npm run dev`, `npm test` and `npm run e2e` cover development and testing. Rules for contributors and AI agents are in `CLAUDE.md`. To run two e2e suites at once (two checkouts, or two Claude sessions), give each its own `E2E_PORT`, at least 1000 apart (for example `E2E_PORT=3100 npm run e2e` and `E2E_PORT=4100 npm run e2e`): every spec's server port is its base number shifted by `E2E_PORT - 3100`, and the bases span 3100 to 3851, so a smaller gap makes the ranges overlap. A busy port fails at once with a clear "already in use" error.

### Automatic deploys (GitHub Actions)
`.github/workflows/ci-deploy.yml` runs typecheck and the unit tests on every pull request and every push to `main`; after a push to `main` passes, it calls a Render **Deploy Hook**. One-time setup: in Render open the service, **Settings**, copy the **Deploy Hook** URL, and turn **Auto-Deploy** to **Off** (so only passing builds deploy); in GitHub open **Settings, Secrets and variables, Actions** and add a repository secret named `RENDER_DEPLOY_HOOK` with that URL. The Playwright e2e suite is not part of CI (about 15 minutes, needs browsers); run `npm run e2e` locally for UI changes.

## Credits and licences

All art, sound and visuals are original to this project or openly licensed. Fonts are *Limelight* and *Cormorant Garamond* (SIL Open Font Licence 1.1). Sound effects are synthesised in the browser. The audio files are the narrator's clips (generated with Kokoro-82M, Apache-2.0, voice *Lily*) and six original waltzes written for the game. Full list in [`docs/ASSETS.md`](docs/ASSETS.md).

## Known limitations

- Not yet tested on **real phones over real Wi-Fi**, a **real TV** or **real speakers**. The sound mix has not been listened to on real hardware.
- Games live in server memory. Closing the laptop's start window, restarting the computer, or a Render restart or idle sleep ends the game.
- One game at a time per laptop; online, each TV gets its own room.
- The Mafia turn ends 10 seconds after the Mafia all confirm, so a sharp-eyed player could notice they agreed quickly (see decisions #29 and #84 in `docs/DECISIONS.md`).
- Esc and A are not announced to screen readers, and ambient audio keeps playing while the game is paused.
- Start-up takes a few seconds, because the server runs TypeScript through `tsx`.
