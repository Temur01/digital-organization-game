# Laboratoriya (`#/laboratoriya`)

Four hands-on experiments. Each has a free bench with live results and a scored run. Nothing accepts typed text or makes a network request.

| Id | Player does | Pure logic |
|---|---|---|
| `parol` | Builds a password from chips and reads its survival time on a logarithmic scale; 5 tasks | `src/lab/password.ts`, `grade.ts` |
| `manzil` | Rebuilds an address and finds its registrable domain; 6 tasks | `src/lab/address.ts` |
| `shifr` | Flips bits of a real SHA-256 hash, watches a message travel, breaks a seal; 5 tasks | `src/lab/sha256.ts`, `seal.ts`, `grade.ts` |
| `ruxsat` | Sets a people × resources table to least privilege; 4 tasks | `src/lab/access.ts` |

Content is in `src/content/lab/`, UI strings in `src/content/uz/lab.ts`, components in `src/screens/lab/`. An `Experiment` object (`experiment.ts`) connects tasks, grading and views; `TaskRun.tsx` runs any of them.

## Password estimator assumptions

The estimator splits the password into the cheapest sequence of known patterns, then multiplies their guess counts. The attacker is assumed to know the pattern used.

- Common password 1,000; first name 5,000; word 7,776 (Diceware list size); keyboard run 500; full date 36,600; year 120; repeated part 2.
- Name or date of the fictional owner: 10, because the attacker has seen the owner's profile.
- Capital letters double a listed part; `@`/`0`/`1`/`3`/`$` substitutions multiply it by 4.
- Anything else is treated as random: character pool (26 + 26 + 10 + 33, only the classes present) to the power of its length.
- Online: 100 guesses per hour on a site that limits attempts. Offline: 10 billion per second, a stolen database with a fast hash. A slow password hash would be far better for the defender.
- Times are for trying every variant; the average is half.
- Words are assumed to be picked at random. The estimate is too optimistic for quotations and related words, and the screen says so. The in-game word list is short; 7,776 stands for the attacker's list.
- With reuse on a breached site the first guess succeeds, whatever the length.

These are teaching estimates, not a strength checker for real passwords.

## Other simplifications

- `<name>.example` is treated as the registrable domain. Real zones such as `co.uk` need the Public Suffix List.
- The seal records who signed instead of doing public-key maths. The hash itself is real and tested against published vectors and Node's implementation.
- HTTPS hides content from the network, not the visited site's name, and says nothing about the site owner's honesty.

## Scoring and session

Each task is worth 2 points. Two-try tasks give 1 point on the second try. Address tasks have one try: 1 point for the owner, 1 for the trust verdict. A permissions table with one wrong cell earns 1 point. Stars use the shared `starsFor`; only full-score tasks count as correct for the defence shield.

`finishActivity({ kind: 'lab', id, ... })` is called once, when the last task is settled. Unfinished runs are kept per experiment in `sessionStorage` under `raqamli-qalqon:session:lab:<id>`, including used tries. Damaged data, or data saved for another task list, is discarded.
