# TODO

## Status
- Stage 1: foundation done (PR open). `[x]` workspaces, shared contract, server (config, lanAddress, /api/info, static+SPA, /host + /player namespaces, device count), client shell + noir theme, Vitest + Playwright, start.bat/start.sh, README dev section.

## Open items
- Run `npm start` on a real LAN and connect a physical phone (only localhost + Playwright verified in Stage 1).
- `docs/SPEC.md` join-code validation and QR code: Stage 2 (lobby).
- Windows firewall prompt: Node may need "allow on private networks" the first time; document in Stage 8 README.
- Client has no unit tests yet (no logic); e2e covers the shell.
- Production runs `tsx` (no compiled server); revisit if startup time matters.
