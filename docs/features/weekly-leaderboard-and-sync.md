# Activity results, weekly leaderboard, and sync

Migration: `supabase/migrations/20261225010000_activity_results_and_weekly_leaderboard.sql`. Rules are tested in `supabase/tests/weekly_leaderboard.sql` (`bun run db:test`).

## One device, several people

Progress remembers its owner (`ownerId`). When another account signs in, `adoptOwner` sets the previous person's progress aside under `raqamli-qalqon:progress:<user id>` and brings it back when they return; unsent results are uploaded only for the account that earned them. Guest progress goes to the first account that signs in.

## Schema

`public.activity_results` stores training-centre results: `user_id`, `kind` (`soc`, `case`, `lab`, `daily`), `activity_id` (1–64 characters), `score`, `max_score` (1–10 000, `score <= max_score`), `stars` (0–3), `finished_at`, `created_at`. The unique key `(user_id, kind, activity_id, finished_at)` makes re-sending harmless.

Signed-in users can select and insert their own rows and nothing else. Guests (`anon`) have no access. Inserts are granted per column without `created_at`, so only the server sets the time a result was received. The same column grant now applies to `mission_results` and `quiz_results`; the columns the client sends are unchanged.

## Weekly points

`get_weekly_leaderboard(limit_count)` covers Monday 00:00 to the next Monday 00:00, Asia/Tashkent.

| Source | Points |
|---|---|
| Each mission | best result this week, scaled to 100 |
| Quiz | the single best quiz this week, share of correct answers scaled to 100 |
| Each SOC shift, case, and lab | best result this week, scaled to 100 |
| Daily practice | best result per Tashkent day, scaled to 20 (at most 140 a week) |

- Stars (missions, shifts, cases, labs) break ties. Equal points and stars share a rank.
- A row counts by `finished_at` and is ignored if that is more than 5 minutes later than `created_at`. A result played offline this week still counts if it syncs before the week ends.
- At most 30 missions and 20 activities of each kind count per person, because ids come from the browser. Raise the caps in a new migration if the content outgrows them.
- `limit_count` is clamped to 1–100. The caller's own row is added at the end if it is outside the limit.
- `get_leaderboard` (all time) and `group_leaderboard` keep their scoring. Training-centre results count only in the weekly table.

## Privacy

Both leaderboards return only rank, the short name (“Ism F.”), points, stars, and `is_me`. No email, user id, position, or individual results. As with the all-time table, guests can read it.

## Client sync

`src/app/sync.ts` queues results in `localStorage` and sends them after sign-in.

- If a table is missing on the server (`PGRST205` or `42P01`), that kind is tried once per flush and stays queued; the others are sent.
- The queue holds 200 items. When it is full, the oldest activity results are dropped first, so they cannot push out missions or quizzes.
- `pullServerBest` reads all pages (up to 20 000 newest rows per table). If activity results cannot be read, missions and quizzes are still restored.
- Merging never lowers a local result: the better score ratio, the most stars, the higher attempt count, and the union of daily-practice days win.

## Rollout order

1. `bun run db:test`
2. `bun run db:migrate`, then `bun run db:verify`
3. Deploy the frontend.

The other order also works: until the migration is applied, the weekly tab explains that it is not enabled and shows the all-time table, and activity results wait in the queue.

## Limits

Scores are reported by the browser. A signed-in user who calls the API directly can submit perfect results, backdate `finished_at` within the current week, or invent ids. The checks bound the damage (at most 30 missions, 60 activities, one quiz, and seven daily practices per week) but do not prevent it. Nor is there a limit on the number of rows an account can insert. Treat the ranking as motivation, not as evidence for staff assessment. Preventing forgery would need server-side scoring of each decision.
