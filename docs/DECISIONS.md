# Decisions log

Decisions the spec left open. Add new ones at the bottom with the stage that made them.

| # | Decision | Why |
|---|----------|-----|
| 1 | npm workspaces monorepo: `shared/` (types, role registry, pure game rules), `server/` (Express + Socket.IO), `client/` (React + Vite + Tailwind). | Keeps game logic pure and testable, shared by server and client types. |
| 2 | Production: the server serves the built client on one port (default 3000). Dev: Vite dev server proxies `/socket.io` to the server. | One URL for phones; one start command for the host. |
| 3 | Config via env / `config.json`: `PORT` (3000), `HOST` (0.0.0.0), `PUBLIC_HOST` (auto-detected LAN IPv4, overridable). | Spec asks for configurable address and port. |
| 4 | Pure game engine in `shared/src/engine` (reducer-style, no I/O); the server owns timers and sockets and calls the engine. A `Transport`/room layer isolates Socket.IO. | Server-authoritative, unit-testable, swappable for an online server later. |
| 5 | Per-recipient views: server builds `PublicView` (host + everyone) and `PrivateView` (one player) separately. The host socket only ever gets `PublicView`. Tests assert no secret fields in host payloads. | Spec's absolute privacy requirement. |
| 6 | Mafia vote: each living Mafia picks a target; the kill locks when all living Mafia confirm the same target. Timer expiry without unanimity → no kill. | Spec prefers no kill over random. |
| 7 | Tie in day vote → one 60 s runoff between tied players; tie again → no elimination. | Spec's preferred rule. |
| 8 | Session token = 32-byte random hex stored in the phone's `localStorage`; reconnect sends it; tokens are never broadcast. | Secure reconnect without accounts. |
| 9 | Disconnected players stay in the game; their actions time out. Host can remove them from the admin panel. Removing a living player kills them silently (no role reveal) and re-checks win conditions. | Spec asks for a documented policy. |
| 10 | Audio: synthesised with Web Audio (original, no licence issues) plus any CC0 files listed in `docs/ASSETS.md`. | Free, no paid assets. |
| 11 | Tests: Vitest for shared + server (including multi-socket integration tests with `socket.io-client`), Playwright for browser e2e with several contexts (host + phones). | TDD per the manager workflow. |
| 12 | End-of-game summary reveals all roles (on TV and phones). | Game is over; standard Mafia practice. Before game end, roles are never public. |
| 13 | Stage 1: ESM everywhere; `shared` consumed as TS source (no build step) by Vite, Vitest and `tsx`. `npm start` = build client, then `tsx server/src/index.ts`. | Minimal tooling; one source of truth for types. |
| 14 | Tailwind v3 with tokens in `tailwind.config.ts`; fonts Limelight + Cormorant Garamond (OFL, via `@fontsource`). | Stable, offline-friendly (no CDN). |
| 15 | `devices:count` `{devices,hosts,players}` is broadcast to both namespaces; it counts all sockets. Contains no game data. | Proves multi-device connectivity; safe for the TV. |
| 16 | `package.json` overrides `rollup` with `@rollup/wasm-node`. | Windows Application Control policies can block rollup's native `.node` binary, breaking Vite/Vitest. WASM build works everywhere. |
| 17 | `lanAddress()` ranks 192.168 > 10 > 172.16-31, penalises virtual adapters (vEthernet, VirtualBox, WSL, Docker…) and skips link-local; `PUBLIC_HOST` overrides. | Phones must reach the printed URL. |
| 18 | E2E runs against the built client on port 3100 via Playwright `webServer`. Needs `npx playwright install chromium` once. | No clash with a dev server. |
| 19 | Stage 2: lobby rules live in `shared/src/lobby.ts` (`LOBBY` config: 5–20 players, 16-char names, 6-char codes from an alphabet without 0/O/1/I/L; `normalizeName`, `normalizeCode`). Server is authoritative; the client reuses them only to pre-validate. | One source of truth for limits; no hardcoded counts. |
| 20 | `Room` is engine-agnostic (players, settings, locked, status, tokens; sockets only as opaque `socketId`). `RoomManager` owns rooms; the server uses one active room created when the host connects. `RoomHooks.onStart` is the explicit extension point where Stage 3 starts the engine; Stage 2 only locks and sets status `starting`. | Keeps Stage 3 additive. |
| 21 | Event contract: player→server `lobby:join`/`lobby:resume`; host→server `host:setDifficulty`/`host:startGame`/`host:removePlayer`; server→client `lobby:view` (public, host + joined players), `lobby:joined` (self + token, owning socket only), `lobby:removed`, `error {code,message}`. Host events are registered only on `/host`, player events only on `/player`: the namespace is the permission check. | Small, typed, and the host can never receive a token. |
| 22 | A disconnected player keeps their slot and name (host may remove them in the lobby). `count` counts joined players; Start needs 5–20 *connected*. Duplicate connection (same token twice): newest wins, old socket gets `error: replaced` and is disconnected; a stale socket's disconnect is ignored. | Matches decision 9 and prevents ghost or hijacked players. |
| 23 | Joining after lock is refused (`locked`); `lobby:resume` with a valid token still works. Unknown token → `bad-token` and the client clears it from `localStorage`. Removed players' tokens die with them. | Spec: join after start refused unless reconnecting. |
| 24 | Names: control and invisible format characters stripped, whitespace collapsed, 1–16 characters, uniqueness is case-insensitive (NFKC-lowercased). | Prevents impersonation via look-alike or invisible names. |
| 25 | QR codes are rendered server-side by the `qrcode` package at `GET /api/qr?text=` (SVG, text ≤ 500 chars). Join URL = `${joinBaseUrl}/join/${code}`. | No client dependency; works offline. |
| 26 | Stage 2 leaves the `/host` namespace unauthenticated (anyone on the LAN who opens `/host` could drive the lobby). Stage 7 (admin) should add a host secret or loopback check. Playwright now runs with 1 worker since specs share one server and active room. | Known limitation, recorded rather than hidden. |
