# Rooms, new missions, and UI improvements

## Goal

Make training more engaging and easier to finish: distinct, believable rooms (main focus), three new missions, and fixes for the friction listed in `docs/UI-UX-REPORT.md`.

## Rooms

- No black void above the walls: walls continue out of frame behind a lit soffit with the room name.
- Side walls have content (windows, panels, shelves, boards). Floors and furniture have contact shading.
- Each room has its own layout, desk tone, rug, and feature wall. The ransomware room is a real server room.
- New furniture lives in `src/game/three/decorExtra.ts`; shared helpers in `kit.ts`; the room shell in `architecture.ts`.
- Furniture that never moves is merged into a few meshes (`mergeStatic` in `kit.ts`) to keep draw calls low on office PCs.
- Unchanged: 960x540 logical coordinates, pathfinding, static shadow map, quality ladder. Every hotspot stays reachable.

## Missions

| Id | Topic | Room |
|---|---|---|
| `m9-messenger-vote` | Messenger account theft through a "vote for me" link and login code | lounge |
| `m10-open-link` | Personal data: public links, forgotten printouts, reporting a mistake | archive |
| `m11-stranger` | Tailgating, visitor checks, propped doors, old drives | entrance |

| `m12-bank-call` | Fake bank calls, payment prompts, "receive money" pages, recovery scams | home |
| `m13-ai-helper` | Checking AI output, hidden instructions in files, unapproved AI extensions | lab |
| `m14-lost-phone` | Lost work phone, public computers, fake "phone found" messages | station |

Missions 12–14 form the fourth map chapter, "Kundalik himoya".

Existing progress is kept; `normalize()` opens mission 9 for players who finished mission 8. Two ranks are added above the existing ones, so nobody loses a rank. Twelve quiz questions are added; their source names the mission, not the handbook.

## UI

- Root font size grows with the viewport, small labels and muted text become easier to read.
- Map: four chapters, one "next mission" card, locked missions keep their icon.
- Briefing: grouped into what happened, objectives, and controls; the start action stays visible.
- Game: the journey indicator moves into the HUD so the room gets more space.
- A short, skippable first-play guide that can be reopened from settings.

## Verification

Typecheck, lint, all tests, production build, and a visual check of all rooms and main screens on desktop and phone widths.
