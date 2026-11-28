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
