# SOC shift ("Navbatchi smena")

Route `#/smena`. The player is the duty analyst and triages eight security alerts per shift. The lesson is twofold: spot real threats behind dull titles, and do not panic over loud but harmless ones.

## Rules

- Three shifts with stable ids: `tong` (easy), `kun` (medium), `tun` (hard). Each has eight alerts, one per `DefenseField`.
- The queue shows only the title, source, time and system severity. Severity never decides the verdict: each level mixes threats and harmless alerts, and every alert offers four responses. `tests/soc.test.ts` checks both.
- Opening evidence spends minutes from the shift budget. The budget is game time; nothing counts down in real time, and deciding is free.
- When the remaining time cannot pay for an item, the item stays closed and the player decides from what is already open.
- A verdict is final: harmless, or action needed plus one response. The explanation follows at once, and the unopened evidence of that alert becomes free to read.
- The run is kept in `sessionStorage` (`raqamli-qalqon:session:soc`) and dropped if it no longer matches the content.

## Scoring (`src/soc/engine.ts`)

| Part | Points |
|---|---|
| Correct verdict | 50 |
| Best response, or a harmless alert closed | 30 |
| Acceptable response (`ok`) | 15 |
| Correct verdict with at least one decisive item opened | 20 |
| Time bonus for the whole shift | up to 40 |

The maximum is 840. The time bonus is full when 30% of the budget is left, and is scaled by the share of alerts decided correctly on decisive evidence. Stars use the shared `starsFor` thresholds.

Two meters start at 100 and do not change the score:

- **Himoya** (defence) drops by the alert's `damage` when a threat is missed, and by half of it after a weak or drastic response.
- **Ishonch** (trust) drops by 15 for a drastic action on a harmless event, 5 for a needless mild one, and 10 for a drastic response to a real threat.

An answer fills the defence shield when the verdict is right and the response is `best` or `ok`.

## Adding or changing an alert

1. Edit the shift in `src/content/soc/`. Keep eight alerts, one per field, and keep the total share of harmless alerts between 35% and 40%.
2. Add 3–5 evidence items. A `finding` makes an item decisive; list the telling rows in `view.mark`. At least one item must stay ordinary. Neither is shown before the verdict.
3. Threats need `damage`, `ifMissed` and exactly four responses: `best`, `ok`, `weak`, `drastic`. Harmless alerts need three or four responses, all `weak` or `drastic`.
4. An innocent explanation must be visible in the evidence and match in detail (address, time, scope), not just be claimed by someone.
5. Check the budget: one decisive item per alert must earn three stars, and opening everything must not fit.
6. Run `bunx vitest run tests/soc.test.ts tests/soc-ui.test.tsx`.

Interface text is in `src/content/uz/soc.ts`, components in `src/screens/soc/`.
