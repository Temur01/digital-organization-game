# Feature documentation

These notes describe the current implementation of recent player-facing and game-content additions. They complement the original product spec, which is historical, and the dated implementation brief in [`../specs/2026-12-25-rooms-missions-ui.md`](../specs/2026-12-25-rooms-missions-ui.md).

For prioritized UX fixes, see [`../UI-UX-PROBLEMS-AND-SOLUTIONS.md`](../UI-UX-PROBLEMS-AND-SOLUTIONS.md). For performance and maintenance recommendations, see [`../PROJECT-OPTIMIZATION.md`](../PROJECT-OPTIMIZATION.md).

## Documents

- [Characters and NPC appearance system](characters-and-npc-appearance.md) — selectable characters, saved identity, sprites, cast assignment, and wardrobe variants.
- [Mission chapters and new scenarios](missions-and-chapters.md) — the 14-mission sequence, six later scenarios, map chapters, unlock behavior, and quiz content.
- [Room rendering and performance](room-rendering.md) — room shell, theme data, contact shadows, static mesh merging, and gameplay constraints.
- [Player guidance and mission journey](player-guidance.md) — the four-stage journey cue, first-play guide, settings access, and navigation behavior.
- [Supplemental quiz scenarios](quiz-scenarios.md) — five new practice situations, learning objectives, and content rules.

## Cross-feature decisions

- Character choice is cosmetic. It does not change mission rules, scores, stars, or unlocks.
- Mission definitions remain data-driven; the mission registry and order drive map grouping and sequential progress.
- Room art remains a presentation layer. Hotspot definitions, mission state, and pathfinding stay in their existing logical coordinate system.
- Guidance is optional and can be revisited. It does not add a separate gameplay state or alter the score.
- User-visible copy remains Uzbek Latin in `src/content/uz/`; these implementation documents are in English.

## Current integration note

All players can choose Bek, Guli, Aziz, or Malika. A signed-in profile’s gender suggests Bek or Guli as the initial selection through `useSuggestedCharacter()`, but the player can choose another avatar. Profile name/position and selected avatar remain separate.

The implementation was inspected to write these documents. The docs do not claim that the current full workspace passes typecheck, lint, tests, or a visual QA pass.
