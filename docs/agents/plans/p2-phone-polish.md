# P2.4 plan — phone polish

## Summary
Phone-only (`client/src/player/*`, no server or shared changes): identical vibration on phase changes, a silent turn cue on the acting phone, a screen wake lock during games, and small accessibility and feedback polish. Governing rule (decision #39): anything another person can see, hear or feel must be identical for every living player.

## Decisions (logged as #101)
- **Vibration**: one hook, `usePhaseVibration(phase, alive, enabled)`. It takes no role and no `canAct`, so it cannot differ by role. It fires `navigator.vibrate(PHASE_PULSE)` (one constant, 70 ms) when `phase` changes to a play phase (nightfall, mafia, doctor, detective, resolution excluded, morning, discussion, voting, runoff, elimination), for living players only. It does not fire on first mount (a reload or reconnect is not a phase change), is feature-detected (iOS Safari has no `vibrate`: skipped silently), and is skipped when the toggle is off.
- **Toggle** "Vibrate on phase changes": default on, saved in `localStorage` (try/catch). Shown only when `navigator.vibrate` exists, so an unsupported phone shows nothing. It sits with "My role" and is the same on every phone.
- **Turn cue**: `TurnCue` wraps the Mafia, Doctor and Detective (while it can act) panels only: a gold border pulse and a "Your turn" header. The wrapper exists only on the acting phone's own screen. `SleepScreen` is unchanged, so it stays byte-identical. No sound.
- **Wake lock**: `useWakeLock(active)`, active while the game runs (not lobby, not game over; unmount releases). Re-requested on `visibilitychange` to visible (the browser drops it when the tab hides). Unsupported means nothing is shown.
- **Hold to peek**: "My role" opens on tap as before; press and hold (400 ms) switches to peek mode that closes on release. Same button, so there is no new element that could differ between phones.
- **Confirm toast**: `useToast` in `PlayerGame` wraps the vote, protect, investigate and confirm actions. The toast is local React state on the acting phone and is cleared when an error arrives. Chat and pick make no toast.
- **Tap targets**: audit found text-only rows under 44 px are non-interactive; the interactive ones are already at or above 48 px. The new toggle uses a 48 px row. The reconnect banner now reads "Reconnecting…".

## Resolved questions
- Vibrate for dead players? No ("every living phone"); ghosts get the same screens but no buzz.
- Does the resolution phase buzz? No: it is the silent beat before morning, and each pulse is a phase the TV also marks.
- Is a toast on the Doctor's phone a leak? No: it is rendered only on that phone, and the Doctor panel already shows more on the same screen.

## Tests first
- `client/src/player/feel/feel.test.tsx`: vibration with the same pattern for civilian/doctor/detective/mafia on the same phase change (mock `navigator.vibrate`); not on first mount, not when disabled, not when dead, not when unsupported (no throw, no toggle); toggle persists and survives a throwing `localStorage`. Wake lock acquired during a game, released at game over and unmount, re-acquired on `visibilitychange`, silent when unsupported. Toast shown after a vote, protect and investigate and cleared on error. Hold-to-peek opens and closes on release, tap still works. Turn cue shown for the acting roles, absent on the sleep screen.
- `night.test.tsx`: the existing byte-identical test is extended with the mafia role and with vibrate and wake lock mocked (the markup must not change).
- `e2e/qa-feel.spec.ts` (phone projects): the acting phone shows the turn cue and the others do not, no horizontal scroll at 360 px.

## Next actions
Plan, tests (red), hooks and components, PlayerGame wiring, reconnect copy, e2e, README, DECISIONS, TODO, PR.
