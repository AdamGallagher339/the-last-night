# The Last Night

Cinematic 1920s Mafia party game. The laptop runs the server and the TV host screen; 5–20 phones join over local Wi‑Fi. (Full README arrives in Stage 8.)

## Run it

Windows: double-click `start.bat`. macOS/Linux: `./start.sh`. Both install dependencies if needed, build, start the server and open the host page.

Or manually (Node 20+):

```
npm install
npm start          # builds the client, serves everything on http://localhost:3000
```

The console prints the host URL and the LAN join URL for phones. Override with `PORT`, `HOST`, `PUBLIC_HOST` env vars.

## Develop

```
npm run dev        # server (tsx watch) + Vite dev server on :5173 with proxy to :3000
npm run typecheck
npm test           # Vitest, all workspaces
npx playwright install chromium   # once
npm run e2e        # Playwright
```

Layout: `shared/` (socket contract, types), `server/` (Express + Socket.IO), `client/` (React + Vite + Tailwind). See `docs/`.

`TLN_FAST=8 npm start` runs every game timer 8x faster (testing only; `npm run e2e` sets it). Leave it unset for real games.
