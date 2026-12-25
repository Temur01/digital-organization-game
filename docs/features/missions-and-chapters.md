# Mission chapters and new scenarios

## Player-facing structure

The mission map contains 14 ordered scenarios grouped into four chapters. Chapter boundaries are data-driven in `ui.map.chapters`; each boundary is the inclusive mission order at the end of that chapter.

| Chapter | Mission orders | Focus |
|---|---:|---|
| Ofis asoslari | 1–4 | Everyday office habits: email, devices, accounts, and workspace |
| Aldov ustalari | 5–8 | Social pressure, impersonation, and urgent situations |
| Ma’lumot qo‘riqchilari | 9–11 | Account theft, personal data exposure, and physical access |
| Kundalik himoya | 12–14 | Personal finance, AI use, and device safety away from the office |

The map computes each chapter’s completion count from the progress store. It also surfaces the next available mission in a single action area, marks the current chapter, and offers a jump list with completion counts. Individual mission cards retain their status, lock explanation, topic, difficulty, duration, and best stars.

## Missions 9–14

| Order | Mission | Room | Training focus |
|---:|---|---|---|
| 9 | **Menga ovoz bering** | Lounge | A familiar messenger account is impersonated to steal access through a “vote” link and login code. |
| 10 | **Hammaga ochiq havola** | Archive | A public share link and forgotten printouts expose personal information; the player must contain and report the exposure. |
| 11 | **Begona mehmon** | Entrance | Visitor verification, tailgating, propped doors, and controlled access to restricted rooms. |
| 12 | **«Bank»dan qo‘ng‘iroq** | Home | Payment approvals, fake bank calls, requests to receive money, and recovery-scam pressure. |
| 13 | **Aqlli yordamchi** | Lab | AI-generated factual errors, hidden instructions in a file, and an unapproved browser extension. |
| 14 | **Yo‘qolgan telefon** | Station | Lost-device reporting, public-computer risk, lock-screen codes, and a fake “phone found” message. |

Each scenario is a regular `Mission` definition: room reference, objectives, hotspots, dialogs, decisions, clues, consequences, lessons, and completion condition. The definitions remain under `src/missions/data/`; the interaction engine remains shared.

## Unlocks and saved progress

`MISSION_LIST` is sorted by each mission’s `order`. `normalize()` fills in missing mission progress and opens a locked mission when all preceding missions are complete. As a result, existing saves retain their recorded mission state and continue forward into newly added content when earlier missions are complete. The progress schema version remains `1`; missing mission records are normalized instead of requiring per-mission migration entries.

`nextMissionId()` and the result screen use the ordered mission list to find the following mission. New scenarios must therefore be registered in `src/missions/data/index.ts` and have unique, sequential order values. Mission unlock arrays still describe scenario completion links, but the list and stored progress drive the map sequence.

The rank list extends through the new content. Thresholds are 0, 5, 10, 15, 20, 27, and 34 stars; the maximum available score is 42 stars across 14 missions. The quiz bank has 12 mission-linked questions for missions 9–14 plus five supplemental scenarios documented in [`quiz-scenarios.md`](quiz-scenarios.md). The current bank has 115 questions: 24 handbook-based, 12 mission-linked, and 79 additional/general practice items.

## Safety and content invariants

- Scenarios remain inert simulations. Fake hosts stay in the reserved `.example` domain, and gameplay does not open real external pages, submit real forms, create files, or collect secrets.
- Mission state and scoring stay in the pure mission engine. Room changes do not determine outcomes.
- Keep every hotspot reachable from the room spawn and preserve the 960×540 logical coordinate system.
- Follow the existing mission data contract and content validation when adding more missions.

## Implementation map

- `src/missions/data/m9-*.ts` through `m14-*.ts` — six new scenarios.
- `src/missions/data/index.ts` — registry and ordered list.
- `src/missions/rooms/index.ts` — room definitions.
- `src/content/uz/ui.ts` — chapter titles, descriptions, and end-of-list copy.
- `src/screens/MissionMapScreen.tsx` — chapter grouping, progress counts, next mission card.
- `src/persistence/storage.ts` — progress normalization and unlock chain.
- `src/app/transitions.ts` and `src/screens/ResultScreen.tsx` — next/previous mission navigation.
- `src/content/quiz/questions.ts` — 12 new mission-sourced quiz scenarios.
