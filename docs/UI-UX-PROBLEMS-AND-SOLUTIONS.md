# UI/UX Problems and Proposed Solutions

## Method

This is a source-based review of the current UI. Problems below are inferred from the implemented flows and screen structure, not from observed user sessions. The acceptance checks are proposals for later implementation and validation.

## Prioritized problem and solution list

| Priority | Problem and evidence | User impact | Proposed solution | Acceptance check |
|---|---|---|---|---|
| P1 · Verified | **Character discoverability and profile choice needed review.** The first implementation showed only Bek and Guli on the entry screens and locked gender-matched profiles to those two. | Aziz and Malika were hard to discover or unavailable to some players. | The current source now displays all four characters on title and account screens. Gender suggests Bek or Guli but does not lock the selector; profile name and position remain separate from avatar choice. | A signed-in player can choose each character, reload, and see the same avatar in map, scene, dialogue, and results. Existing profile data and old Bek/Guli saves still load. |
| P1 · Implemented | **The 14-mission map can require substantial scanning.** Chapter grouping and progress help; the next-mission card has a “show on map” action that scrolls to and focuses that card. | Players may still need to orient themselves among a long set of completed and locked missions. | Preserve the next-mission CTA and show-on-map behavior. A compact chapter jump list with completion counts sits under the next-mission card; it scrolls to the chapter and focuses its heading. Replayable missions stay visible. | At desktop and 320px mobile width, players can identify and reach the next mission without scanning every card; completed missions remain reachable. |
| P1 · Implemented | **Briefings can become tall on small screens and at 1.5× text scale.** Story, fact, objectives, controls, safety note, and start/back actions share a long card. | Players may overlook controls or need repeated scrolling to start. Enlarged text can push the primary action far from the top. | Keep the story, objectives, and controls as separate sections; add a compact sticky start action on mobile after the heading. Keep the safety note adjacent to the start action and ensure the sticky action does not cover focused content. | At 320px width and all supported text scales, the start action is visible or reachable with one predictable scroll; keyboard focus is never hidden behind it. |
| P2 · Implemented | **The journey cue may compete with content at narrow widths.** Full labels appear on map, briefing, and result; gameplay uses the compact HUD version. | Long Uzbek labels can wrap unevenly or reduce available space, particularly with enlarged text. | At narrow widths, show a compact step label with a clear progress track, while retaining the full ordered list in the accessibility tree. Keep labels short and use a visible focus state for the two valid back-navigation actions. | No horizontal overflow or clipped labels at 320px and 1.5× scale; screen readers announce current position and completed stages; buttons only appear for valid destinations. |
| P2 · Verified | **The first-play guide was easy to lose after dismissal.** It first appeared during mission one and could be reopened from Settings. | A player might not remember the Settings path while in a mission. | The current pause menu now opens the same guide; the Settings entry remains. Neither path should reset mission progress. | From an active or paused mission, keyboard and pointer users can reopen and dismiss the guide; mission state, clues, score, and first-play marker remain correct. |
| P2 · Implemented | **Results contain many competing layers.** Score, rank changes, decisions, clue explanations, lessons, celebration, and next actions all share one long view. | Players may focus on animation or score and miss the specific behavior they should carry into work. | The lessons (“remember these”) and the next action now follow the score directly. Keep detailed decisions and clues below, and keep retry/map actions at the end. | In a quick screen-reader and visual review, the user can find the result, one practical lesson, and the next action without traversing decorative content. |
| P3 · Documentation updated | **Quiz provenance and counts can drift.** The code had 60 questions while README/source descriptions disagreed. | Players and maintainers may see incorrect scope or source claims. | The pool now has 65 questions. README and the question-bank comment describe handbook, mission-linked, and additional practice content separately; the five new questions are explicitly labeled supplemental. | The reported total matches unique question IDs; each question has four distinct option IDs, one valid `correct` value, an explanation, and a clear source label. |

## Verification status (2026-12-25)

- **Checked in the browser:** each of the four characters is kept after a reload; main screens have no sideways scrolling at 320 px and 360 px with 1.5× text.
- **Covered by tests:** chapter jump list and show-on-map focus, guide reopening without progress changes, unique quiz questions with valid answers.
- **Still open:** character choice with a real signed-in account, a screen-reader pass, real phones, and first-time players ([session script](usability-session.md)).

## Related feature notes

- [Characters and NPC appearance](features/characters-and-npc-appearance.md)
- [Missions and chapters](features/missions-and-chapters.md)
- [Player guidance and journey](features/player-guidance.md)
- [New supplemental quiz scenarios](features/quiz-scenarios.md)
