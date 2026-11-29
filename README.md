# The Last Night

A cinematic 1920s Mafia party game for a room full of friends. One laptop runs the game and shows the story on the TV; everyone else plays on their own phone. 5 to 20 players, no accounts, no internet service needed once it is installed.

> **How it feels:** the TV is the narrator ("The town is falling asleep…"), each phone is a secret. You are told privately whether you are Mafia, Detective, Doctor or a Civilian, the night plays out, the town argues and votes, and one side wins.

## What you need

- A laptop (Windows 10/11 or macOS) with **Node.js 20 or newer**: download the "LTS" installer from <https://nodejs.org/en/download> (default options are fine).
- A TV with an HDMI input, plus an HDMI cable (or a screen-sharing method you already use).
- Wi-Fi that every player's phone and the laptop are **both on** (see [Wi-Fi pitfalls](#wi-fi-pitfalls)).
- 5 to 20 phones with a normal browser (Safari, Chrome). Nothing to install on them.

## First-time install and one-click start

1. Download this project (green **Code** button → *Download ZIP* on GitHub, then unzip it) or copy the folder to the laptop.
2. Start it:
   - **Windows:** double-click `start.bat`.
   - **macOS:** double-click `start.command`. (If macOS says it is from an unidentified developer, right-click the file → *Open* → *Open*, once. If it says it cannot be opened because it is not executable, run `chmod +x start.command start.sh` once in Terminal.)
   - **Linux / Terminal:** run `./start.sh`.
3. The first start installs the game (internet needed, one or two minutes). Every start after that takes a few seconds. A browser window opens on the **host screen**. Keep the black start window open while you play; closing it ends the game.

The start window prints two addresses: `Host screen (this laptop)` and `Players join on their phones`.

## Connecting the laptop to the TV

1. Plug the HDMI cable into the laptop and the TV, and pick that HDMI input on the TV.
2. **Windows:** press `Win + P` and choose **Duplicate** (TV mirrors the laptop) or **Second screen only** (TV only, best picture). **macOS:** *System Settings → Displays* → choose the TV → *Use as* → **Mirror for…** (or extended display, then drag the browser window onto the TV).
3. Make the host page full screen: **F11** (Windows) or **Ctrl + Cmd + F** (macOS). Press the same keys to leave.
4. Click **Enable sound** on the host screen once (browsers block sound until you click). Use the speaker icon to set the volume; sound plays on the laptop/TV, not on phones. The narrator is **Lily**, a refined British voice speaking slowly in the manner of a 1920s newsreel. Her lines are **pre-recorded** and ship with the game (`client/public/narration/`), so she works straight away, offline, and on the online site too. On the laptop, lines that name a player ("... was found dead this morning") are spoken live by **Kokoro** (a free voice that runs on the laptop; the **first start downloads it once, about 330 MB**); until it is ready, and online, those lines are said without the name while the TV shows it, and anything not recorded falls back to your browser's built-in voice. Switch the narrator off, change its volume, or pick another Kokoro or browser voice in the speaker panel (other voices are spoken live, not from the recordings); the **M** key mutes it too.

## Players join

On the lobby screen the TV shows a **QR code**, a **6-character room code** and the address. Players either scan the QR code with their phone camera, or open the address and type the room code, then enter a name (up to 20 players; names must be different). When at least five are in, the host presses **Begin the Night**. After that nobody new can join (a player who is already in can reconnect, see below).

### Wi-Fi pitfalls

- Phones and laptop must be on the **same Wi-Fi network**. Mobile data on a phone will not reach the laptop.
- **Guest networks** and some café/hotel/office/school Wi-Fi use *client isolation*, which stops devices from seeing each other. If the QR code opens nothing, try the home network, or turn on the laptop's **mobile hotspot** and join the phones to it.
- A VPN on the laptop can hide it from the phones. Turn it off while you play.
- If the TV shows an address that does not start like `192.168.…` or `10.…`, the laptop may be on a different network than you think. Set `PUBLIC_HOST` (below).

### Firewall

The first time the game starts, the laptop's firewall may ask whether to allow Node.js.

- **Windows:** tick **Private networks** and press *Allow access*. If you pressed Cancel and phones cannot connect: open *Start → "Allow an app through Windows Defender Firewall"* → *Change settings* → find **Node.js JavaScript Runtime**, tick **Private**, OK. (If the entry is missing, *Allow another app…* → browse to `C:\Program Files\nodejs\node.exe`.) Make sure your Wi-Fi is set to a **Private** network (*Settings → Network & internet → Wi-Fi → your network → Private*).
- **macOS:** if a prompt asks "Do you want the application node to accept incoming network connections?" press **Allow**. To fix it later: *System Settings → Network → Firewall → Options…* and make sure **node** is set to *Allow incoming connections* (or turn the firewall off while you play at home).

### Changing the port or the address

Defaults: port `3000`, and the laptop's Wi-Fi address is detected automatically. To change them, set environment variables before starting:

- Windows (Command Prompt): `set PORT=4000` then `start.bat`; for the address shown on the QR: `set PUBLIC_HOST=192.168.1.50`.
- macOS/Linux: `PORT=4000 PUBLIC_HOST=192.168.1.50 ./start.sh`.

## Play online (free, Render)

Instead of the laptop you can run the game on the internet for free, so players can join from anywhere. The laptop way above keeps working exactly as before; this is an extra.

You need a free [GitHub](https://github.com) account (the one that holds this project) and a free [Render](https://render.com) account.

1. Go to <https://render.com> and choose **Get Started**, then **Sign in with GitHub**. A private repository works too: when Render asks, allow its GitHub app to see the `the-last-night` repository.
2. In the Render dashboard click **New +**, then **Blueprint**, and pick the **the-last-night** repository. Render reads the file `render.yaml` and shows one free web service named `the-last-night`.
3. Click **Apply** (no card needed for the free plan). Wait for the build to finish (a few minutes the first time); the service then says **Live**.
4. Open `https://<your-service-name>.onrender.com/host` on the TV (or the laptop plugged into the TV). The name is shown at the top of the service page in Render.
5. The TV shows a QR code and a room code. Players scan the QR code with their phone from anywhere, enter a name, and you press **Begin the Night** as usual.

Things to know about the free plan:

- **It sleeps** after about 15 minutes without visitors. The first visit afterwards takes about a minute to wake it up; open the `/host` page a few minutes before guests arrive.
- **A restart loses a game in progress.** The game lives in memory (decision #70). Render restarts the service when it is redeployed and now and then on its own, so do not rely on a game surviving that. The lobby code changes too.
- **The narrator is pre-recorded.** Lily's recordings ship with the site, so she speaks online too. Live Kokoro needs a large download and more memory than a free instance has, so it is off online; lines that name a player are therefore spoken without the name (the TV still shows it).
- **Each TV gets its own room**, so several groups can play at once (up to 50 rooms; creating more than 5 rooms in 10 minutes from one network is refused). Rooms nobody has been in for 2 hours are removed.
- **The host link.** Your TV page remembers its room, so a reload carries on with the same game. To show the same game on another screen, press the small **Room** button at the top right of the host screen, then **Show** or **Copy host link**, and open that link on the other device. Treat the link like a password: anyone who has it can control your game. **New game room** in the same menu abandons the game and starts a fresh room.
- Settings (all optional, in the Render dashboard under **Environment**): `PUBLIC_URL` if you add your own domain; the others are set by `render.yaml`.

## How a game flows

1. **Lobby** – players join; the host picks **Normal** or **Difficult** and begins.
2. **Roles** – each phone privately reveals its role with a short cinematic. "My role" on a phone shows it again any time (tap to hide). Mafia see who their teammates are.
3. **Night** – the TV announces whose turn it is, without saying who they are. The **Mafia** have 60 seconds to chat secretly and *all* choose and confirm the same victim (if they disagree, nobody dies); once they all confirm, the choice is locked and their turn ends 10 seconds later. The **Doctor** (30 seconds) protects one player (themselves included). The **Detective** (30 seconds) investigates one player. The Doctor's and Detective's turns always run their full time, so the TV never hints whether they are alive. Everyone else sleeps (their phone looks the same as the sleepers).
4. **Morning** – the TV tells the town who died, or that the night was quiet, or that a shot was saved (phones just say "Look to the screen"). Dead players keep watching.
5. **Discussion, then vote** – everyone talks (out loud!); then each living player votes on their phone. A tie goes to a runoff between the tied players; a tie again means nobody is eliminated. People who do not vote abstain. The TV shows who was eliminated but **never their role** until the game ends.
6. **Repeat** until the Mafia are all gone (**Town wins**) or the Mafia equal the Town (**Mafia wins**). The TV then reveals every role.

**Normal vs Difficult:** in Normal the Detective is told "MAFIA" or "NOT MAFIA". In Difficult they get a clue instead: someone who was targeted or protected "was not alone"; a Mafia member or the Doctor "was not home"; anyone else "had a quiet night".

**Casebook:** the Detective's phone keeps every past result for the whole game: tap **My role**, and the Casebook sits under the role card. Nobody else can see it.

## The host's admin menu

Press **A** or **Esc** (or the small icon in the top corner) on the host screen. Every action asks you to confirm.

| Control | What it does |
|---------|--------------|
| Pause / Resume | Freezes the story, timers and player actions; the TV and phones show "The story is paused". |
| Restart phase | Restarts the current phase with a fresh timer, clearing that phase's choices. |
| Skip scene | Skips a cinematic (not a phase where players must act). |
| Advance | Moves straight to the next phase. |
| Cancel waiting action | Ends a night phase now, exactly as if the timer ran out. |
| Remove player | Removes a player who has disconnected for good so the game can continue. |
| End game | Ends the game now with no winner and shows everyone's roles. |
| Restart game | Back to the lobby with the same players, ready to start a new game. |

## Troubleshooting

- **`start.bat` says Node.js is not installed:** install it from <https://nodejs.org/en/download> and run it again (reboot if it still cannot find it).
- **The window closes immediately:** run `start.bat` again; it now pauses on errors so you can read them.
- **Phones cannot open the page:** same Wi-Fi? firewall allowed? guest network / client isolation? See above. Test by typing the printed address into the laptop's own browser.
- **"Address already in use":** another program uses port 3000 (or a game is still running in another window). Close it or use another `PORT`.
- **A player's phone went blank or reloaded:** just reopen the join page in the same browser: they return to their seat with their role. If they join from a second tab, the older tab is replaced.
- **No narrator voice:** it starts after you click **Enable sound**; check the Narrator box in the speaker panel. If the Kokoro voice could not download (no internet on first start), the browser's own voice is used (Edge or Chrome on Windows have them); restart with internet to retry. `TLN_TTS=off` turns Kokoro off; `TLN_TTS_DTYPE=q8` picks the smaller (about 90 MB), slower voice file.
- **No sound:** click **Enable sound**, check the TV/laptop volume, and the speaker icon volume.
- **Someone left and the game waits:** open the admin menu and use **Remove player**.
- **The Windows firewall question never appeared:** see [Firewall](#firewall).

## Under the hood

How it is built (workspaces, server authority, how secrets never reach the TV, adding an online server later): [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md). The privacy review: [`docs/PRIVACY_AUDIT.md`](docs/PRIVACY_AUDIT.md). Requirements and decisions: [`docs/SPEC.md`](docs/SPEC.md), [`docs/DECISIONS.md`](docs/DECISIONS.md).

## Free resources and licences

Everything is free and original or openly licensed; the full list is in [`docs/ASSETS.md`](docs/ASSETS.md): fonts *Limelight* and *Cormorant Garamond* (SIL Open Font Licence 1.1), the `qrcode` library (MIT), CSS-generated fog and film grain, and **all sound is synthesised in the browser**, so there are no audio files to license. Code libraries (React, Vite, Express, Socket.IO, Framer Motion, Tailwind…) are MIT/ISC-licensed.

## Testing

What was tested, how, and what could not be tested here is in [`docs/TESTING_REPORT.md`](docs/TESTING_REPORT.md).

## Known limitations

- Not yet verified on **real phones over real Wi-Fi**, a **real TV** or **real speakers**; only automated browsers (Chromium, WebKit with iPhone and Pixel profiles) were used. The sound mix has not been listened to on real hardware.
- A game lives in the server's memory: closing the start window or restarting the computer ends it.
- One game at a time per laptop (online, one per TV, many in parallel).
- Phones play no sound by design; countdowns on phones trust the phone's own clock.
- The Mafia phase ends the moment the kill is locked, so a sharp-eyed player could notice the TV moving on quickly (decision #29).
- The admin menu keys (A/Esc) are not announced to screen readers.
- Ambient audio keeps playing while the game is paused; scene changes pass through black.
- The server runs TypeScript through `tsx` (no compiled server), so start-up takes a couple of seconds.

## For developers

```
npm ci
npm run dev          # server (tsx watch) + Vite dev server on :5173 proxying to :3000
npm run typecheck
npm test             # Vitest, all workspaces
npx playwright install chromium webkit   # once
npm run e2e          # Playwright: desktop, phone-webkit, phone-chromium, tv projects
```

`TLN_FAST=8 npm start` runs game timers 8× faster (testing only; `npm run e2e` sets it; `0` or unset is real time). Rules for contributors and AI agents are in `CLAUDE.md`.

### Re-recording the narrator

The narrator's lines live in `shared/src/spoken.ts` (what she says) and `client/src/host/narration/narrationFor.ts` (what the TV shows). After changing any narration text, run:

```powershell
npm run narration:render
```

It renders each new or changed line with Kokoro (`bf_lily`, speed 0.85), writes `client/public/narration/*.mp3` and `manifest.json`, and removes clips that are no longer used. The first run downloads the model (about 330 MB) unless `KOKORO_CACHE` points at an existing model folder. Commit the result: a test fails if a spoken line has no clip.
