# Training centre

`#/markaz` (`src/screens/HubScreen.tsx`) is the entry point for everything outside the mission story. It opens from the main menu and the office map.

## Defence shield

Every answer in any mode is recorded against one of eight defence fields (`FIELDS` in `src/types/activity.ts`): phishing, accounts, malware, data, network, cloud, physical, incident. `src/progress/mastery.ts` turns the recent answers into a percentage per field, and `src/ui/ops/GirihShield.tsx` draws them as the eight petals of a girih star. The weakest field gets a direct suggestion, mapped in `FIELD_MODE` (`src/content/uz/training.ts`).

## Modes

| Mode | Route | Rules | Notes |
|---|---|---|---|
| Navbatchi smena | `#/smena` | `src/soc/` | [soc-shift.md](soc-shift.md) |
| Kiber tergov | `#/tergov` | `src/cases/` | [investigations.md](investigations.md) |
| Laboratoriya | `#/laboratoriya` | `src/lab/` | [lab.md](lab.md) |
| Kunlik mashq | `#/kunlik` | `src/daily/`, `src/progress/{review,streak}.ts` | [daily-practice-and-achievements.md](daily-practice-and-achievements.md) |
| Yutuqlar va sertifikat | `#/yutuqlar` | `src/achievements/` | [daily-practice-and-achievements.md](daily-practice-and-achievements.md) |
| Bilim sinovi, Nishonlar zali | `#/sinov`, `#/nishon` | `src/quiz/` | [quiz-scenarios.md](quiz-scenarios.md) |

## Shared contract

- Each mode has a pure engine, typed content, and a screen. Engines import neither React nor the store.
- A finished run is reported once through `finishActivity(ActivityResult)` in `src/app/store.ts`. The store keeps the best result under `kind:id`, updates the shield, and queues the result for sync. Results with `maxScore <= 0` are ignored.
- Quizzes and daily practice report answers through `recordAnswers`, which also feeds the review schedule.
- Runs in progress live in `sessionStorage`; stored data is validated and dropped when the content ids no longer match.
- `tests/hub.test.tsx` checks that the totals shown on the hub match the real content. Update `MODES` when you add a shift, case, or experiment.
- Pages use `TrainingPage` (`src/ui/ops/`), Lucide icons, and JetBrains Mono for technical evidence only.
