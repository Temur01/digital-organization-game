# UI/UX Review: Current Player Experience

## Scope and method

This review follows the current implementation from the title screen through character selection, the 14-mission map, briefing, 3D simulation, and result review. It is based on source and interaction structure; no moderated usability sessions or cross-device visual QA are claimed.

## Journey analysis

### 1. Entry and character choice

The title screen gives new and returning players separate primary actions. Guest players reach a data-driven four-character selector with a role, personality copy, and visible selection state. The saved character is reused across the map, briefing, game scene, dialogue, and results.

**Strength:** the roster is cosmetic and the UI says all characters have identical abilities. This keeps identity choice separate from score and difficulty.

**Status:** current source shows all four characters on title and account screens. A profile gender now suggests Bek or Guli without locking the selector, separating profile identity from avatar choice. Verify selection persistence after reload.

### 2. Mission map

Four chapters group 14 missions by learning theme. Chapter progress, lock state, duration, difficulty, and stars give players information before choosing. A dedicated next-mission area makes the normal progression path easier to find.

**Strength:** the map has a useful balance between guided sequence and visible replay/progress information. New content is grouped instead of appended as one undifferentiated list.

**Friction:** chapter boundaries are configured by mission order in UI copy. Reordering or inserting missions requires updating those boundaries as well as the mission registry and unlock data. The next-mission card now has a “show on map” action that scrolls to and focuses the relevant card; verify the behavior at narrow widths and with reduced motion.

### 3. Mission briefing

The briefing exposes scenario context, objectives, controls, threat, difficulty, duration, and a safety note. Its information is grouped under “what happened”, “your objectives”, and “controls”, and the start action remains in the same card.

**Strength:** this reduces the chance that players enter a simulation without knowing what they are trying to do or how to interact.

**Friction:** the view can still be tall on phones or at enlarged text settings. The main action should remain reachable without obscuring objectives or controls.

### 4. Simulation and guidance

The HUD presents the current objective, clue count, score, pause, and a compact journey position. The 3D room can be complemented by the accessible hotspot list. A first-play guide explains movement, inspection, clue marking, and decisions; it can be dismissed and reopened from Settings.

**Strength:** orientation survives the transition into the 3D scene, and the guide can pause play until the player is ready.

**Friction:** the compact journey marker needs visual checks alongside the mission title and HUD controls at narrow widths and 1.5× text size. The guide can now be reopened from Settings and the pause menu; verify the modal does not alter mission state.

### 5. Results and learning

The result screen combines score/stars, decisions, clues, lessons, and next actions. The journey indicator links back to the map or current briefing, supporting review and retry.

**Strength:** outcomes include explanation rather than only a pass/fail result.

**Friction:** the result screen has several layers of information. The key learning and next action should remain visible before decorative celebration elements.

## New features reviewed

- Four-stage mission journey indicator, with a compact HUD variant and limited back-navigation.
- First-play guide with a persistent seen setting and manual reopening from Settings.
- Four map chapters and six new missions (9–14), expanding the learning path to 14 missions.
- Four selectable base characters and a runtime NPC wardrobe/cast system.
- More distinct room shells and themes with contact shading and static geometry merging.

Detailed behavior, code references, and extension notes live in [`docs/features/README.md`](features/README.md). The prioritized problem-to-solution list and current status are in [`docs/UI-UX-PROBLEMS-AND-SOLUTIONS.md`](UI-UX-PROBLEMS-AND-SOLUTIONS.md).

## Recommended follow-up

1. Verify signed-in character choice persistence across reload, map, scene, dialogue, and results.
2. Check next-mission reveal and chapter context after completion, on desktop, mobile, and enlarged text.
3. Check the briefing action and stepper at 320px and 1.5× text scale, including keyboard focus visibility.
4. Review wardrobe recoloring, portrait crops, WebP alpha edges, and walk cycles for every base character and a sample of outfit variants.
5. Confirm guide reopening from pause and Settings does not alter the active mission or first-play marker.
6. Conduct a brief first-time-player session with the script in [`docs/usability-session.md`](usability-session.md): ask participants to start a mission, identify a clue, make a decision, and explain the result without coaching.

## Limits

This is a source-based UX review. It does not report participant findings, actual usability metrics, or a completed visual QA pass. Repo-wide typecheck, lint, tests, and build status should be recorded separately from this document.
