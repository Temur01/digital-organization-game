# Daily practice and achievements

## Daily practice (`#/kunlik`)

Five questions a day. `src/daily/select.ts` builds the set from the question pool, the mistakes book, the field levels and the date, so the same day and progress always give the same set:

1. up to 3 questions whose review date has come (oldest first);
2. one question from each of the two weakest fields;
3. date-seeded questions, preferring fields not used yet.

Questions waiting in the mistakes book for a later date are left out unless the pool is too small, and ids missing from the pool are skipped. Each item stores why it was picked and its option order.

Finishing calls `finishActivity` with empty `answers` and `recordAnswers` once. `recordAnswers` updates the shield and the mistakes book, so filling `answers` too would count every reply twice. Extra practice from the mistakes book calls only `recordAnswers`: it adds no streak day.

The session lives in `sessionStorage` (`raqamli-qalqon:session:daily`) and is dropped when it is from another day, malformed, or refers to changed questions. A set finished after midnight still counts for the day it was started, so the new day's set stays available.

## Achievements (`#/yutuqlar`)

`src/achievements/engine.ts` computes 24 achievements from `LocalProgress`; only the ids of earned seals are saved (`progress.seals`), so a seal is never taken back. `src/app/background.ts` stores them after each result, even when the page is not opened. To add one, add a rule there and its text in `src/content/uz/achievements.ts` (the types require both).

Some rules follow the current state and can be lost: first-choice and clue achievements read each mission's last result, and shield achievements read the current level. Their descriptions say "last attempt" where that applies. Ids of shifts, cases and labs are listed in `SOC_IDS`, `CASE_IDS` and `LAB_IDS`; tests should be extended if they change.

## Certificate

Available when all 14 missions are complete and the shield is at least 60% (percentages are rounded down). It prints on one A4 landscape page: a copy is mounted directly under `body`, and print CSS hides the other children. The named `@page certificate` keeps the orientation from affecting the mission result printout. Guests see their hero's name and a note about signing in. The certificate states that it is not an official qualification.

The star and border patterns are generated in `src/achievements/girih.ts`.
