# Organization setup and group competition

> **Status (2026-12-25): implemented** in migration `20261225000000_organizations_and_groups.sql`; it takes effect once the owner runs `bun run db:migrate`. Until then the two screens say that the section is not enabled and the rest of the game works as before. The sections below are the original proposal; [Implemented version](#implemented-version) records the decisions.

## Purpose

Let an organization identify its Raqamli Qalqon workspace and, optionally, compare staff learning outcomes. Signed-in players can also create or join a group and compete through a group leaderboard. Organization reporting and group competition are optional; neither should block playing missions or quizzes.

## Current project behavior

- The organization display name and domains currently come from the build-time `companyConfig` in `src/app/config.ts`.
- A signed-in profile currently stores a name, gender, and position. There is no organization membership or group field.
- Mission and quiz results sync for signed-in accounts; guests keep progress locally until they sign in and sync.
- The existing leaderboard is global. Its RPC returns abbreviated display names, points, stars, and the current-player marker.
- Supabase row-level security currently lets users read their own profile and results. Organization and group reporting therefore needs deliberate, limited server-side access; it must not expose raw result rows to every member.

## Product principles

1. **Optional participation:** players can skip organization association and group play, and can change those choices later.
2. **Clear purpose:** explain what is shared, with whom, and how scores are calculated before a player opts in.
3. **Minimum disclosure:** expose only the aggregate or competition data needed for the chosen feature.
4. **Verified membership:** entering an organization name alone must not grant access to its staff reports. Use an invite code or administrator-issued invite link; domain verification can be a later option.
5. **No employment decisions:** present scores as learning progress, not as a staff performance or employment ranking.

## Organization setup

### Organization identity

Keep `companyConfig.name` as the default display name for the deployed organization. Add an organization setup flow for an authorized administrator to create or edit the organization profile:

- Organization display name (required, 2–80 characters).
- Optional short name and logo.
- Optional organization join method: invite code/link; do not use a free-form name as proof of membership.
- Optional reporting setting, off by default until the administrator enables it and the purpose is shown to staff.

If the product remains a single-organization build, the admin-configured name should populate the existing config during deployment. If the product supports multiple organizations, store organization records in the backend and associate users through an explicit membership record. Do not silently infer organization membership from email domain.

### Player association

Add an optional organization item to profile/onboarding, after account creation or as a skippable step:

- Primary action: **“Tashkilotga qo‘shilish”**.
- Secondary action: **“Hozircha o‘tkazib yuborish”**.
- Join by invite code/link, then show the organization name and ask the player to confirm.
- Profile displays the current organization and a **“Tashkilotdan chiqish”** action.
- Leaving an organization stops future inclusion in its reports. Explain the configured retention behavior for prior aggregates before confirming.

Suggested Uzbek helper text: “Tashkilotga qo‘shilish ixtiyoriy. Natijalaringiz faqat ko‘rsatilgan umumiy hisobot va tanlagan guruh musobaqalarida ishlatiladi.”

## Optional staff results analysis

### Opt-in and visibility

Organization-level analytics should be disabled until staff have received a plain-language notice and the organization has enabled the feature. The player should be able to opt out in profile settings. Show a preview of the included data and audience before consent.

Recommended initial report:

- Number of participating staff and reporting period.
- Mission completion rate and average or median score.
- Quiz completion and average score.
- Topic-level strengths and areas for practice.
- Trend over time, using aggregated values.

Do not include staff names, emails, individual answer payloads, or per-person histories in the organization report. Do not provide an individual drill-down by default. The player can still see their own profile insights.

### Small-group privacy

Suppress an aggregate breakdown whenever the cohort is too small to protect participants. Use a configurable minimum of **5 participants** as the initial product proposal. Apply the threshold to each team, department, time period, or filter combination, and do not let report viewers narrow filters until a suppressed group becomes identifiable. Show a simple message such as “Guruh bo‘yicha hisobot uchun ishtirokchilar soni yetarli emas.”

### Reporting data

For the first release, calculate aggregates server-side from the existing mission and quiz result tables. Return only aggregate values through an authenticated, organization-scoped RPC or equivalent backend endpoint. Validate organization membership and report permission on the server for every request. Never rely on hiding UI controls as access control.

## Group creation and competition

### Player flow

1. Player opens **“Guruhlar”** from the home/map or leaderboard screen.
2. Screen explains that group competition is optional and shows their current groups.
3. Player chooses **“Guruh yaratish”** or **“Taklif kodi bilan qo‘shilish”**.
4. Group creator enters a name (2–40 characters), selects a competition period, and sees the scoring rule before creating it.
5. The app creates a shareable invite code/link. The code can be revoked or regenerated by a group admin.
6. Members can view the group standings, leave the group, or report an inappropriate group name.

Suggested Uzbek UI labels:

- “Guruhlar”, “Guruh yaratish”, “Taklif kodi bilan qo‘shilish”
- “Guruh nomi”, “Musobaqa muddati”, “Taklif kodini ulashish”
- “Guruh reytingi”, “Guruhdan chiqish”, “Guruhni boshqarish”

Use a clear empty state: “Hali guruhga qo‘shilmagansiz. Do‘stlaringiz yoki hamkasblaringiz bilan bilim sinovida qatnashing.” Include create and join buttons, without an auto-join prompt.

### Competition rules

- Group membership is opt-in and requires a signed-in account so results can be attributed consistently across devices.
- A player can belong to more than one group, but group standings must count that player once per group.
- Initial scoring proposal: sum each member’s best score per mission plus their best quiz score during the active competition period. Display the formula beside the leaderboard and mark ties clearly.
- Support a group size limit and rate limits for creating groups and redeeming invite codes to reduce spam and guessing.
- Only results completed during the selected competition period count. Define timezone handling in the group settings and show start/end dates in the player’s local display.
- Group standings show a display name (prefer first name plus initial or a chosen nickname) and points. Do not expose email, answer-level details, or private profile fields.
- Group owner can rename the group, rotate the invite code, end a competition, and remove members. Members can leave without owner approval.
- Never use competition results as organization HR ranking. Keep this messaging visible near the score and in group setup.

### Group leaderboard states

- Loading, network error with retry, empty group, active competition, completed competition, and player not yet ranked.
- Show the signed-in player’s rank and points without requiring the player to scroll to the bottom.
- If fewer than two members have eligible results, show progress toward a meaningful competition instead of a fake ranking.
- Use accessible labels for rank, score, and competition status; do not rely on medal color alone.

## Suggested backend model

Treat this as a proposal, not an existing schema. Add migrations only when implementation is approved and ready.

- `organizations`: id, name, optional branding, reporting configuration, created/updated timestamps.
- `organization_memberships`: organization id, user id, role, analytics opt-in status/timestamp, joined/left timestamps.
- `groups`: id, organization id nullable (allow community groups if desired), name, owner id, invite token hash, status, competition start/end, scoring version.
- `group_memberships`: group id, user id, role, joined/left timestamps.
- Optional aggregate snapshot table only if needed for scale; snapshots must not retain identifying per-person data.

Use unique constraints for active memberships and hashed, expiring/revocable invite tokens. Define RLS policies for membership changes, and use narrowly scoped security-definer functions only where aggregate queries require them. Fix `search_path`, validate the caller’s membership/role inside each function, revoke default public execution, and grant only the required roles. Avoid direct broad reads of result tables for organization managers.

## Implemented version

| Decision | Choice |
|---|---|
| Tenancy | One organization per deployment (`organizations.singleton`) |
| First administrator | Project owner only: `bun run db:org-admin <email> ["Name"]`, after that account has registered |
| Joining | 10-character invite code or link. The server stores only its hash; organization codes last 30 days; the player confirms the name before joining |
| Groups | Limited to the organization, up to 50 members, 7, 30, or 90 days |
| Score | Best score per mission plus best quiz score, finished inside the period (`scoring_version` 1). A result synced late counts if the server receives it within one day of the end |
| Fewer than two results | No ranking; the screen shows how many members have results |
| Reporting | Off by default; each member opts in separately. Turning it off clears every consent |
| Report privacy | At least 5 participants (5–50) for the report and for every breakdown; percentages rounded to 5; participants shown in steps of 5; fixed periods only |
| Retention | Nothing is stored. Reports are calculated live, so leaving or opting out also removes the player from past periods |
| Rate limits | 12 code attempts an hour and 5 new groups a day per account |
| Reported group names | The organization administrator sees them and can reset the name |

Tables have RLS enabled, no policies, and no grants: the browser can only call the functions, and each one checks membership and role. `bun run db:test` starts a temporary local PostgreSQL, applies every migration, and checks access as an administrator, member, removed member, opted-out member, and outsider (`supabase/tests/`).

Not included: logo upload, email-domain verification, chosen nicknames, cross-organization groups, and naming a second administrator in the app (the owner can run `db:org-admin` again).

Known limit: scores are calculated in the browser, as for the global leaderboard. The server checks ranges and dates but cannot prove that a mission was really played, which is one more reason not to use results for employment decisions.

Main files: `src/app/community.ts` (API), `src/screens/OrganizationScreen.tsx`, `src/screens/GroupsScreen.tsx`, `src/ui/Community.tsx`, `src/content/uz/community.ts`, `tests/community.test.tsx`.

## Decisions to validate before implementation

- Is this deployment single-organization (admin config) or multi-organization (tenant records)?
- Should groups be restricted to an organization, or may players create cross-organization groups?
- Which score formula and competition period options should ship first?
- What is the organization report retention period, and how does opt-out affect previously computed aggregates?
- Who can enable reporting and invite staff: organization admin, project admin, or both?

Recommended MVP assumption: one organization per deployment, invite-code membership, optional organization analytics, and opt-in groups limited to that organization. Keep community groups and cross-organization comparisons out until the access model is settled.

## Acceptance criteria

- A player can skip organization association and still use the complete game.
- A player can join and leave an organization using an invite mechanism; a typed organization name alone cannot join.
- Organization reporting is off until enabled and explained, and staff can opt out.
- Organization reports show aggregates only and suppress every breakdown below the configured minimum cohort.
- Signed-in players can create a named group, invite members, join by code, compete, and leave.
- The group leaderboard only returns data to active members and shows its scoring rule and date range.
- No group or organization view returns email, full answer records, or hidden profile fields.
- Guest players see that account sign-in is required for shared competition, with an option to continue playing as a guest.

## Implementation outline

1. Decide single-tenant versus multi-tenant organization model and reporting ownership.
2. Add organization membership and consent flows, with backend authorization and privacy tests.
3. Add group and membership schema, invite lifecycle, and server-side leaderboard query.
4. Build organization and group screens with loading, empty, error, and accessibility states.
5. Validate RLS/RPC access using member, non-member, owner, and opted-out accounts before enabling real staff reporting.
