# Stage 1 plan — foundation

## Summary
Monorepo (npm workspaces `shared`/`server`/`client`), typed Socket.IO contract, Express+Socket.IO server with LAN detection, React/Vite/Tailwind noir shell, tests proving two devices see the same connected count.

## Decisions (resolved here, logged in DECISIONS.md)
- ESM everywhere; `shared` is consumed as TS source (`main: src/index.ts`) by Vite, Vitest and `tsx`. No build step for shared/server; `npm start` = build client, then `tsx server/src/index.ts`.
- Tailwind v3 (config tokens), fonts: Limelight (display) + Cormorant Garamond (body), both OFL 1.1 via `@fontsource`.
- Connected-device count = all sockets on `/host` + `/player`; event `devices:count` `{devices, hosts, players}` broadcast to both namespaces (carries no secrets).
- Socket wiring isolated in `server/src/transport.ts`; HTTP in `app.ts`; startup in `index.ts`.
- E2E runs on port 3100 against the built client, to not collide with a dev server.

## Open questions -> answers
- Join code in `/join/:code`: shell only displays it; validation arrives with the lobby (Stage 2).
- Client unit tests: none yet beyond e2e (no logic worth testing); shared has event-contract tests.

## Tests first
1. `server/src/lan.test.ts` — private ranges preferred, virtual adapters skipped, fallback.
2. `server/src/app.test.ts` — `/api/info` returns `{joinBaseUrl, port}`; SPA fallback; unknown `/api/*` is 404 JSON.
3. `server/src/transport.test.ts` — two `socket.io-client` connections both receive count 2; count drops on disconnect.
4. `shared/src/events.test.ts` — namespace/event constants.
5. `e2e/count.spec.ts` — host + two player contexts show the count update.

## Next actions
scaffold -> tests (red) -> implement server -> client shell -> e2e -> start scripts, README, ASSETS, DECISIONS, TODO -> PR.
