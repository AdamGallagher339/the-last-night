# Privacy audit (Stage 7)

Rule: the host/TV socket never receives roles, Mafia ids, night actions, detective results or Mafia chat before game over. This lists every server → client message, who gets it, and why it is safe. "Room" = the players who have joined the active room.

## Socket.IO, server → client

| Event | Recipients | Content | Why it is safe |
|---|---|---|---|
| `devices:count` | host + all player sockets (online: only the host and phones of one room) | counts of connected sockets | numbers only; online a room never learns another room's size |
| `lobby:view` | host + room | room code, join URL, player `{id, name, connected}`, counts, difficulty, locked | no tokens, no socket ids, no roles (`Room.publicView`) |
| `lobby:joined` | the joining socket only | own id, name, **session token** | emitted to one socket (`socket.emit`), never broadcast; never sent to the host |
| `lobby:removed` | the removed player's socket | none | no payload |
| `error` | the socket that caused it | `{code, message}` | generic codes; cancel-action and wrong-phase messages are identical for all roles (decision #64) |
| `game:public` | host + room | phase, `endsAt`, `paused`, `pausedAt`, night number, difficulty, players `{id, name, alive, connected}`, morning outcome, vote state (who has voted, never for whom), closed vote rounds, elimination, winner and `summary` **only at gameOver** | built by `publicView`; the roles appear solely in `summary`, which is `null` unless `phase === 'gameOver'`. Pause/`pausedAt` are timing only |
| `game:private` | one player's own socket | that player's role, teammates (Mafia only), own night panel, own vote options. **Ghosts only** (dead players, game running): `ghost` = every player's role, the ghost chat, the Detective's casebook, and during night phases the live Mafia picks/lock/chat, the Doctor's protection and the Detective's result. Living players always get `ghost: null` | `publishPrivate` looks up the player's `socketId` and emits to that socket alone; the host namespace is never a target |
| `game:closed` | host + room | none | no payload |
| `game:notice` | host + room | one public line, e.g. "Ann has left Blackwood." | text is built from the name only; a silent removal does not say what role the player had or whether they were alive before |

Client → server `ghost:chat` (player namespace only): accepted only from a dead player while the game runs (the engine returns `forbidden` to the living and `wrong-phase` outside a running game); text is cleaned, capped at 200 characters and limited to 5 messages per 10 s per player. It has **no broadcast**: the message is stored in game state and appears only inside the `ghost` field of dead players' `game:private` views, so living players, the Mafia and the TV (which never receive `game:private`) cannot get it. Ghosts also see the live Mafia chat read-only; nothing flows from ghosts to the Mafia, because `mafia:chat` still needs a living Mafia in the Mafia phase.

Client → server admin events (`host:pause`, `host:resume`, `host:restartPhase`, `host:skipCinematic`, `host:advancePhase`, `host:cancelAction`, `host:endGame`, `host:restartGame`, `host:removePlayer`) are registered on the **host namespace only**, which requires the host key (served only to loopback). A player sending them is ignored. Payloads are validated (`removePlayer` takes a bounded string id); every listener is wrapped by `guardSocket`.

## HTTP

| Route | Notes |
|---|---|
| `/api/info` | join URL and port |
| `POST /api/rooms` (online only) | returns `{code, hostToken}` to the caller that created the room and nobody else; `no-store`; 5 per 10 min per IP, 50 rooms max. The token is never in a socket payload or view (test: `online.test.ts`, no payload to any host or phone contains it). Local mode: the route does not exist |
| `/api/host-key` | **loopback only**; phones get 403; always 403 online (hosts use their room token) |
| `/api/qr` | renders the text it is given |
| static client | public assets only |

## What admin actions can and cannot tell the TV

- Pause, resume, restart phase, skip, advance, cancel: change only the phase or timer, which the TV already shows. Restarting a Mafia phase wipes picks and chat on the server; nothing about them is published.
- Cancel waiting action ends a night phase exactly like a timeout, with the same result for Mafia, Doctor and Detective, so the TV learns nothing about whose action it was or whether that role is alive (decisions #29, #64).
- Removing a living disconnected player: public view shows them dead; the notice is the departure line only. If that decides the game, the summary then follows (game over).
- End game: ends with no winner; the summary is shown because the game is over.

## Automated checks

- `server/src/game/privacyAudit.test.ts`: plays a full game with skip, advance, pause/resume, restart phase, cancel (doctor and detective), a mid-game removal and end game; asserts the host socket only ever received `devices:count`, `lobby:view`, `game:public`, `game:closed`, `game:notice` or `error`; runs `assertNoSecrets` (tokens, the Mafia chat line, the detective clue) on every host payload before gameOver; checks no role name appears outside phase names; checks the public stream on every phone too.
- `server/src/game/game.test.ts`: the same for whole games to a win.
- `server/src/game/ghost.test.ts`: over sockets, two ghosts chat while four living phones are connected; asserts every living phone's whole received stream never contains the ghost text, every `game:private` they received has `ghost: null`, `ghost:chat` from living players is rejected, and the host stream carries only allowed events, passes `assertNoSecrets` (with the ghost text as a known secret) and never contains a `ghost` key. `shared/src/engine/ghost.test.ts` covers the view contents, rate limit, history cap, pause, game over and a mid-game removal. `e2e/qa-ghost.spec.ts` checks the real phones and the TV page.
- `assertNoSecrets` forbidden keys: token, session, socketid, role, mafia, detective, doctor, nightaction, target, clue, secret, chat.

## Known side channel

The Mafia phase ends early when the kill locks (decision #29): a TV watcher can tell the Mafia agreed. Doctor and Detective always run their full timer so their liveness is not revealed.

## Online mode (hosted, many rooms)

- `/host` sockets authenticate with `{code, hostToken}`; a wrong code, a wrong token, another room's token or the loopback key is refused (`unauthorized`).
- A host socket is bound to one room and joins only that room's `host:<code>` channel. Lobby views, public views, notices, `game:closed` and device counts reach that room's host and that room's phones only. Tests run two games in parallel and assert no payload of room A (host or phones) contains room B's code or player names, that host streams only carry the allowed events and pass `assertNoSecrets`, and that host A's admin events and `removePlayer` cannot touch room B.
- Host token exposure: it exists in the creator's HTTP response, the creator's localStorage and the `#host=` link the host chooses to copy. It is never sent to phones. The link uses the URL fragment, so it is not sent in requests or logs.

## Room store (optional Redis, P2.5)

Nothing new reaches any client: persistence adds **no socket event and no view field**. The one new message is a `game:notice` with the fixed public text "The story resumes…" to a restored room's host socket (test: `persist/restart.test.ts` checks every payload the TV receives after a restore for tokens and roles). The store is server-side only and holds the lobby and the full engine state (names, roles, night picks, chat), so it is as sensitive as server memory: use Render's internal connection URL, not a public one. Session tokens and host tokens are written only as SHA-256 hashes (tests assert the plain values never appear in the stored JSON); a restored player resumes by presenting the original token, which is hashed and compared in constant time. Entries expire after the 2 h idle limit and are deleted when a room is removed.

## Evening scoreboard and Play again (P3)

New public field: `LobbyPublicView.scoreboard` (`games`, `rows[id, name, games, wins, points]`, `highlights[game, winner, title, name, detail]`). It is built only from finished games and written only in the game-over hook, so it can reveal what the Gazette already revealed about earlier games and nothing about the one being played; roles are re-dealt every game. Field names avoid the forbidden-key list in `assertNoSecrets`. Tests (`server/src/game/scoreboard.test.ts`): the board stays empty and unchanged during a game, during game two every lobby and public payload to the TV and phones passes `assertNoSecrets` with all tokens as known secrets and keeps the old board unchanged, a phone cannot trigger `host:playAgain`, and `host:playAgain` / `host:newEvening` are host-namespace events refused mid-game. New events carry no payload.

## Character portraits (P3.3)

New public field `portrait` on `LobbyPlayerView` and `PublicPlayer`: one of fourteen allow-listed ids, chosen by the player (or dealt by the server from the free ones) in the lobby. It is not derived from, and never read by, anything role-related, so it adds nothing to what the TV can learn; roles are dealt without looking at it. The server validates every id against the allow-list (join and `lobby:setPortrait`; changing is refused once the game starts). Tests: `shared/src/portraits.test.ts` (ids contain no role word), `shared/src/engine/portraits.test.ts` (public player objects keep `portrait` and no role/team key), `server/src/lobby/lobby.test.ts` (set/refuse over sockets; host payloads pass `assertNoSecrets`), `server/src/room/portraits.test.ts`, `client/src/portraits/*.test.tsx` (the WANTED bill shows only name; SVG markup has no role word). The eliminated player's bill never shows a role.

## Optional roles (P3.1)

New fields and who can see them (tests: `server/src/game/extraRoles.test.ts`, `shared/src/engine/extraViews.test.ts`, `client/src/host/extraScenes.test.tsx`):

| Field | Host/TV | Phones | Why |
| --- | --- | --- | --- |
| `settings.bodyguard / mayor / jester` | yes | yes | Public by design: a role is in the deck, not who holds it. |
| `revealedMayorId` (public view) | yes | yes | The Mayor's reveal is public by design; null until they choose. |
| `votes[].weight` (closed rounds) | yes | yes | A revealed Mayor's ballot; only after the round ended. |
| `night.guard` / `bodyguard.guardingId` | never | only the Bodyguard | Secret night action; ghosts also see `tonight.guardingId`. |
| `mayor { revealed, canReveal }` | never | only the Mayor | The Mayor's private view; `canReveal` is false at night. |
| History `guard` and `reveal` entries | only in the game-over summary | same | Gazette only. |

- The `watch` phase is public (a phase name, like `doctor`) but exists only when the toggle is on, runs a fixed `nightSeconds` and never ends early, so it does not say whether a Bodyguard lives. Its TV scene is generic.
- A guard sacrifice reaches the TV as an ordinary `morning: killed`; the TV cannot tell it from a Mafia kill.
- Phones that are not the Bodyguard get the same "Close your eyes" screen in the `watch` phase.
- Test `plays a night watch, a Mayor reveal and a Jester win without leaking to the host` checks that no host payload before game over contains a role name or the guard choice (settings and `revealedMayorId` excepted).
