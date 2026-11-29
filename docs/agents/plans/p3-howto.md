# P3.5 — How to play (TV attract loop + phone rules sheet)

Goal: teach the rules without anyone reading a manual. Content has ONE source (`shared/src/howto.ts`), built from the role registry + the room's settings, so it cannot drift.

## Design
| Topic | Decision |
| --- | --- |
| Content | `buildHowTo(settings, difficulty)` → ordered cards (5 base, one per toggled role, timers, Difficult clues); `roleGlossary(settings)` → enabled roles only (name/objective/ability). Role text is taken from `getRole`, never retyped. Contains rules only, never who holds a role. |
| TV loop | `host/howto/AttractLoop` fills the free band between guest list and controls (`flex-1 min-h-0`), hides itself when the band is too short (20 guests). Starts after 20 s without interaction, cycles every 7 s, hides on any interaction, pauses while settings or the full-screen rules are open, absent when `view.locked`. Reduced motion: no fade, cards swap. |
| TV on demand | "How to play" button in the lobby header → full-screen `HowToOverlay` (Esc / click closes). |
| Phone | `player/howto/HowToLink` + `HowToSheet` (scrollable, role glossary). In the lobby and beside "My role". Uses public settings only. |
| Privacy | Only `view.settings` / `pub.settings` / difficulty (already public). No new socket events. |

## TDD
1. shared: content for defaults, each toggle, custom timers, difficulty; glossary lists only enabled roles.
2. client: loop idle/pause/locked/reduced motion; overlay Esc/click; phone sheet; lobby button; no render during a game.
3. e2e: layout at 1280x720, 1920x1080, 3840x2160 with the loop running never overlaps QR/code/guests/Start; phone sheet at 360 px.

Out of scope: narration of the rules, per-role illustrations beyond a simple glyph.
