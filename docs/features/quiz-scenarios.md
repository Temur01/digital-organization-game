# Quiz scenarios

The question bank holds 115 four-option questions (`QUIZ_QUESTIONS`), 26 true/false statements (`MYTHS`), and 48 target-range items (`THREATS`). All player-facing text is in Uzbek Latin.

| Origin | Questions | How `source` labels it |
|---|---|---|
| "Digital hygiene for public servants" handbook (2025) | 24 | Handbook section |
| Missions 9-14 | 12 | Mission number and title |
| Additional practice, original eight topics | 29 | «Umumiy xavfsizlik tavsiyasi» or «Qo‘shimcha amaliy ssenariy», plus a subject |
| Additional practice, five new topics | 50 | «Qo‘shimcha mashq», plus a subject |

Additional practice is general security advice. It does not cite the handbook, a law, or statistics.

## Topics added to the bank

Each topic has ten questions in its own file under `src/content/quiz/questions/`.

| Topic | File | Situations covered |
|---|---|---|
| `cloud` | `cloud.ts` | App consent, files of a leaving colleague, wrong tenant, version history after ransomware, shared responsibility, inherited folder permissions, stale open links, phishing through a genuine share notice, deletion through sync, meeting recordings |
| `mobile` | `mobile.ts` | APK sent as a wedding invitation, first steps after installing one, accessibility permission, SIM swap, charging in public, phones without updates, preparing for loss, location scope, automatic photo upload, QR device linking |
| `physical` | `physical.ts` | Expired visitor badge, whiteboard, paper jam, clean desk, working on a train, courier signature, open server room, broken shredder, lost badge, shared door code |
| `supply` | `supply.ts` | Codec pop-up, extension with a new owner, cracked software, vendor remote access, invoice mismatch, look-alike code package, contractor account, vendor breach, cameras with default passwords, test data |
| `incident` | `incident.ts` | Entered password, ransomware screen, whom to call, keeping evidence, a manager's response, journalists, message recall, choosing a backup, password order, false alarms |

## Packs

| Pack ID | Topics | Pool |
|---|---|---|
| `QUIZ_ID` (mixed) | All | 115 |
| `aldov-ustalari-v1` | phishing, social, deepfake | Existing |
| `himoya-vositalari-v1` | password, network, malware | Existing |
| `malumot-qoriqchisi-v1` | data, facts | Existing |
| `bulut-mobil-v1` | cloud, mobile | 20 |
| `ofis-hamkorlar-v1` | physical, supply | 20 |
| `hodisaga-javob-v1` | incident | 10 |
| `haqiqat-afsona-v1` | True/false practice, not ranked | 26 |

Every topic belongs to exactly one themed pack. Pack IDs are stored with results on the server and in local bests, so never rename them. Session length, scoring, and the 50/50 hint are unchanged. The incident pack holds exactly one session of questions, so replays show the same ten in a different order until more are added.

## Writing rules

- Describe one concrete workplace situation. All four options must be something a colleague might really do.
- Keep one option clearly best, and make the explanation say both why it is right and what to do next.
- Do not let length reveal the answer. In the five new topics the correct option may be strictly the longest in at most 25% of questions (never by more than 12 characters), and strictly the shortest in at most 25%.
- Spread the correct option IDs evenly over `a` to `d`. Options are shuffled in play, but authoring order must not become a habit.
- Avoid making "report it to IT" the giveaway: distractors also report, but too late, through a compromised channel, or after destroying evidence.
- Use only `.example` hosts. Do not invent statistics, laws, or incident figures.
- Keep options under about 85 characters so they fit the 3D answer boards in the target range, and `THREATS` text within 56.

## Positions worth keeping when editing

- **Encrypting computer:** disconnect it from the network, leave it on, and call IT, who decide about power. Memory can hold evidence.
- **Public USB charging:** attacks are rare. A wall socket with your own adapter is the simple answer, not refusing to charge.
- **Changed passwords:** start from a clean device, with email first, because it resets the others. Changing a password may not revoke a connected app or an open session.
- **Message recall:** treat the message as read and report it.
- **Backups:** restore a copy from before the intrusion, onto a cleaned system.

## Tests

`tests/quiz-content.test.ts` enforces the contract above. `tests/quiz-packs.test.tsx` checks pack coverage and `tests/shooting.test.tsx` checks the target items.
