# Investigations ("Kiber tergov", `#/tergov`)

The incident has already happened. The player reads the evidence, rebuilds the attack and finds where it could have been stopped. Five fictional cases, all unlocked, 8–10 minutes each.

| Id | Field | Story |
|---|---|---|
| `ochiq-ombor` | cloud | A folder with citizens' applications was opened to anyone with the link |
| `kamera` | network | A camera with its factory password let an outsider into the office network |
| `soxta-majlis` | phishing | A deepfake director orders a payment in a video meeting |
| `yetkazib-beruvchi` | malware | A trusted accounting program ships a poisoned update |
| `ichki-iz` | data | Client data leaves through a departing employee's account; the colleague everyone suspects is cleared by the records |

## Play and scoring (100 points)

1. **Dalillar, 40.** Mark the evidence that shows the attack. Points = `40 × max(0, hits − extra marks) / relevant items`, so marking everything does not pay. An item must be opened before it can be marked. Every item is explained after submission.
2. **Zanjir, 36 / 24 / 12.** Put the steps in order with the up/down buttons. Steps in the right place lock after each check. After the third failed check the order is revealed, and each locked step gives 1 point.
3. **Xulosa, 10 + 2 × 7.** Choose the root cause, then two measures. The debrief lets the player try every measure and see where it cuts the chain.

Stars use the shared `starsFor` thresholds. `finishActivity({ kind: 'case', id, answers })` runs once, when the case is closed. `answers` holds one entry per relevant evidence item, one `incident` entry for the chain (ok if solved in two checks), one for the root cause (the case's field) and one per best measure.

Cases in progress live in `sessionStorage` (`raqamli-qalqon:session:cases`), one state per case. States older than 12 hours, or with ids that no longer exist, are dropped on load.

## Code

- `src/cases/engine.ts`: pure rules; `rng` and `now` are injected. `src/cases/session.ts`: save, load, validate.
- `src/content/cases/*.ts`: one file per case. `src/content/uz/cases.ts`: interface text.
- `src/screens/cases/`: stages. `ChainAxis` draws the attack chain, `Artefact` renders each evidence kind (log, email, chat, note, photo, form, table, chart).

## Add a case

1. Add the id to `CASE_IDS` in `src/cases/types.ts`. Ids are saved with results, so never rename one.
2. Write `src/content/cases/<id>.ts` and register it in `index.ts` in the same order as `CASE_IDS`.
3. Follow the contract checked by `tests/cases.test.ts`:
   - 7–9 evidence items, at least 3 of them ordinary; 5–6 steps; one correct root cause; 5–6 measures, two of them `best`.
   - Each step's `at` time appears in its evidence as `DD.MM` and `HH:mm`, and no two steps share a time.
   - Relevant items mark the decisive lines with `key: true`; ordinary items have none.
   - Every `best` measure has `breaks`, the first step that would not have happened. A measure may break the chain and still not be best, if it costs more than it solves.
   - Hosts end in `.example`; IP addresses are private or reserved for documentation.
4. For a new picture, add an id to `PhotoArtId` and draw it in `PhotoArt.tsx`. Repeat everything important in the caption text, because the drawing is hidden from screen readers.

Blame a gap in the process, not a person. If a character looks suspicious, include the record that clears them.
