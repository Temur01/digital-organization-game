# Player guidance and mission journey

## Four-stage journey cue

The shared journey cue names the four stages in Uzbek Latin:

1. **Missiyani tanlang** — mission map.
2. **Tayyorgarlik** — mission briefing.
3. **Amalda sinang** — live simulation.
4. **Xulosa oling** — result and lessons.

The cue is presentation-only and derives its labels from `ui.journey`. It does not change routes or mission state itself. Completed stages show a checkmark; the active stage uses `aria-current="step"`.

On the map and briefing/result screens the full indicator provides orientation. In the live simulation it is compact and sits under the mission title in the HUD to preserve room height. The compact version exposes the current position and label as an accessible name.

Navigation is intentionally limited to safe points in the journey: from briefing, step 1 returns to the map; from results, step 1 returns to the map and step 2 reopens the current mission briefing. The live game does not expose clickable step navigation while a mission is active.

## First-play guide

`PlayGuide` explains movement, hotspot interaction, clue marking, and decision scoring. It opens automatically only after the first mission reaches the exploring phase and only while all mission attempt counts are zero and `settings.guideSeen` is false. Opening it pauses the 3D scene. Closing it marks the guide as seen in the normal settings/progress persistence.

Players can reopen the same guide from Settings or the pause menu. Reopening it does not clear or rewrite the first-play marker. The dialog can be dismissed with its visible action or Escape through the shared modal behavior.

The copy lives in `ui.guide` in `src/content/uz/ui.ts`; the content is not embedded in the modal component.

## Accessibility and responsive behavior

- The full indicator is a labeled navigation landmark with an ordered list, current-step semantics, and buttons only for stages that have a real destination.
- Step labels and completed state remain in the accessibility tree even when the visible marker is a number or checkmark.
- The compact HUD indicator provides a concise screen-reader label instead of repeating four long labels in the narrow gameplay header.
- The first-play guide is a shared modal, so it uses the project’s focus and Escape handling.
- The full indicator collapses visually on small screens; its accessible stage labels remain available.

## Implementation map

- `src/ui/JourneySteps.tsx` — full and compact variants and optional back-navigation callbacks.
- `src/content/uz/ui.ts` — journey and guide copy.
- `src/ui/HUD.tsx` — compact live-game indicator.
- `src/screens/MissionMapScreen.tsx` — stage 1.
- `src/screens/BriefingScreen.tsx` — stage 2 and return to map.
- `src/screens/ResultScreen.tsx` — stage 4 and review navigation.
- `src/ui/PlayGuide.tsx` — guide dialog.
- `src/screens/GameScreen.tsx` — first-play condition and simulation pause while open.
- `src/ui/SettingsPanel.tsx` and `src/ui/PauseMenu.tsx` — manual guide reopening.
- `src/persistence/schema.ts` and `src/types/models.ts` — optional persisted `guideSeen` setting.

## Follow-up review points

- Verify the four visible full-step labels fit without collision at narrow widths and at 1.5× text scale.
- Confirm the compact HUD label remains understandable alongside mission title, score, clue count, and pause control.
- Validate that first-play guide dismissal persists after reload and that manual reopening never changes mission progress.
- Recheck reduced-motion behavior when changing guide or journey animations.
