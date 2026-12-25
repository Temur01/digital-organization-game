# New supplemental quiz scenarios

Five questions were added to the 60-question pool. Each is a short workplace situation with four choices, one answer key, an explanation, and a supplemental source label. The wording and answer options are in Uzbek Latin. These questions are additional practice, not citations to the 2025 handbook or specific mission text.

| Question ID | Scenario focus | Correct response teaches |
|---|---|---|
| `qr-code-overlay` | Unverified workplace QR code | Do not scan an unexpected code; confirm the notice through the responsible official channel. |
| `mfa-push-bombing` | Repeated MFA prompts with a caller posing as IT | Reject unrequested prompts and report through an independently verified IT channel. |
| `ai-private-data` | Personal records proposed for upload to an unapproved AI tool | Do not expose personal data; use an approved tool and only permitted minimal or de-identified information. |
| `unknown-usb-drive` | Found USB drive with an enticing label | Do not connect unknown media to any device; give it to IT/security. |
| `supplier-bank-change` | Urgent supplier bank-account change | Verify payment changes using contact details already known to be genuine. |

## Quiz behavior

The questions join `QUIZ_QUESTIONS`, so they are available in the mixed quiz and in topic-based packs that include their topics. The quiz engine samples the configured session length and shuffles answer order. These additions increase the current pool from 60 to 65; they do not alter session length, score rules, or leaderboard IDs.

## Content quality checks

- Keep each scenario fictional and self-contained. Do not include real URLs, real payment details, or asks for actual secrets.
- Make the best response clear from the situation without relying on the player to guess hidden policy.
- Keep distractors plausible but do not recommend trying suspicious links/files on a personal device.
- The `correct` field must reference an existing option ID; every option ID within a question must be unique.
- Give an explanation that names the risk and the safe next step; label supplemental material honestly in `source`.

## Source file

Question definitions live in `src/content/quiz/questions.ts`. `src/content/quiz/packs.ts` filters them by topic; no pack or quiz engine change is needed for these additions.
