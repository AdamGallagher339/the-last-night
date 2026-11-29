# P3 plan: play again + evening scoreboard

## Summary
A party plays several games in one evening. After the Gazette the host can press **Play again** (same players and settings, fresh secret roles, straight back through the intro) besides **Return to lobby**. The room keeps an **evening scoreboard**: games played, wins and points per player, and one fun superlative per finished game. Shown on the TV (lobby + Gazette screen) and compactly on phones in the lobby. It is saved with the room (P2.5 store) and reset by **New evening** or when the room is closed.

## Decisions made
- Scoring (simple, fair): everyone on the winning team gets a **win** = 2 points; a winner who is still **alive** at the end gets +1 survivor bonus. Losing team: 0. A game the host ended early (no winner) is not counted at all. Players who have left the room are not scored.
- Superlative (one per game, computed only at game over from the history): Sharpest Detective (found most Mafia), Guardian Angel (Doctor saves), Most Suspected (most votes received, min 2), First to Fall (fallback). First candidate in that order, skipping the previous game's title when another candidate exists, so the evening stays varied.
- Board is plain public data (`games`, `rows[{id,name,games,wins,points}]`, `highlights[{game,winner,title,name,detail}]`), carried in `LobbyPublicView.scoreboard`. It changes only inside the game-over hook; the server then re-broadcasts the lobby view. Keys avoid the secret-key list in `assertNoSecrets`.
- Idempotent: `Room.gameScored` is set when the result is recorded and cleared at `start()`; both are saved in the snapshot, so a restored finished game is never counted twice.
- `host:playAgain` (only at game over): refuse with `not-enough-players` (nothing changes) if fewer than 5 are connected; otherwise drop disconnected players, reopen, start. Players already in the lobby (joined meanwhile) are included. `host:newEvening` (lobby or game over, never mid-game) clears the board.
- Snapshot adds optional `scoreboard` and `scored`; restore re-sanitises them (old snapshots lack both).

## Open questions
- None blocking. A phone that merely lost Wi-Fi at the moment of Play again is dropped and must rejoin when the lobby is next open; the TV button label shows how many are in.

## Loose ends
- P3.1 (roles) may touch `GameSummary`; scoring only reads `players[].team/alive/role` and `history`.

## Next actions
1. Failing tests: shared scoreboard (scoring, superlatives, sanitising), server (privacy, play again, new evening, persistence round-trip), client (TV board, phone compact board, buttons).
2. Implement shared module, Room fields, GameService hook, wiring, persistence.
3. UI, e2e, docs (DECISIONS, TODO, PRIVACY_AUDIT). Merge main, typecheck, test, e2e, PR.
