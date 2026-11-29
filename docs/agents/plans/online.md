# Plan: online hosting on Render free (ponytail bundle)

Request: run the game on a free online host as well as the laptop. Graph: `docs/agents/graphs/online.md`. Laptop mode must behave exactly as today.

## Decisions
- **Mode**: `config.mode` = `online` when `TLN_MODE=online` or `RENDER` is set, else `local`. Online base URL = `PUBLIC_URL` else `RENDER_EXTERNAL_URL` (else `http://localhost:PORT`), trailing slash stripped; join links and QR use it. `trust proxy 1` online only (Render sits behind one proxy; the rate limit needs the real client IP).
- **Host auth online**: `POST /api/rooms` creates a room and returns `{ code, hostToken }` (32 random bytes hex, stored on the `Room`, never in any view). The `/host` socket authenticates with `{ code, hostToken }` (timing-safe). Local mode keeps the loopback host key; `/api/host-key` answers 403 online.
- **Per-room host**: after auth a host socket carries `socket.data.roomCode` and joins channel `host:<code>`. Every host event and every host-bound emit (lobby view, game public view, notices, closed, device counts) is scoped to that code. Local mode uses the same code path with its single active room, so there is one implementation.
- **Limits** (online only): 50 rooms; 5 creations / 10 min / IP (in-memory sliding window, injectable clock); a room with no host socket and no connected player for 2 h is deleted by a 1-minute `unref`'d sweeper that also disposes its game (timers cleaned). Local mode: no limits, no sweeper.
- **Device counts** online are per room (host + joined phones of that room), so one table never learns another's size. Local keeps the global count.
- **TTS**: `TLN_TTS` defaults to `off` online (Kokoro needs ~330 MB model + RAM); the browser voice is used. `TLN_TTS=on` can force it.
- **Start**: keep `tsx` (it is a normal `dependency`, installed even with `NODE_ENV=production`); `npm run start:online` runs the server without rebuilding. Build uses `npm ci --include=dev && npm run build` because Vite/TypeScript are devDependencies and Render may set NODE_ENV=production.
- **Client**: `/api/info` now says `mode`. Online `/host`: reads `#host=CODE.TOKEN` from the fragment (stores it, strips it from the address bar), else localStorage (`tln.host`, try/catch), else `POST /api/rooms`. An `unauthorized` connect error (room expired / server restarted) clears storage and creates a new room. A discreet "Room" button in the host tray reveals the Host link (token only in the fragment) with Copy and "New game room" (confirm).
- Abandoned rooms (New game room) are not force-closed; they expire by idle. Simple, no new event.

## Resolved questions
- tsx vs compiled server: tsx; no new build step, and laptop mode is identical.
- Cross-room player leaks: players already join the channel `room:<code>`; the only global emit was `devices:count` and host broadcasts, both now scoped.
- Free-tier sleep and restarts lose games: documented (decision #70 stands).

## Next actions (tests first)
1. Tests: config detection/URLs; rate limiter; RoomManager cap + expiry (fake timers); `POST /api/rooms` (creates, 429, 503 cap, host-key 403 online); host socket auth by token; host A cannot act on room B; two parallel games isolated and host streams secret-free; Host link/online client unit test.
2. Implement config, RoomManager, online router, transport/lobby/game scoping, index wiring, TTS default.
3. Client online host flow; `render.yaml`; scripts.
4. Docs: README, DECISIONS, PRIVACY_AUDIT, TODO. Full suites once, manual smoke, PR.
