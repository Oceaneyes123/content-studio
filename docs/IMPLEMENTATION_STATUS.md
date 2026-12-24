# Implementation status

## P0 — Foundation and production management

Implemented in `dashboard/`. The overview and pipeline read live SQLite data. The inbox supports single and bulk capture, duplicate-title checks, table/list/Kanban views, archive/restore and conversion into a production. Six editable seed profiles demonstrate separate channel identities. The production workspace includes briefs, research sources, sequential stage dependencies, manual progress and publication dates, and an audit trail. The engine registry supports manual handoff and channel compatibility.

The app runs on loopback with an operator-owned SQLite database. Existing scriptwriting skills, narration tools, episode files and external repositories retain their current workflow.

## Verification

- Migrated and seeded SQLite on Windows. Verified a first-time migration with a separate database and a repeat deploy against the development database.
- Passed linting, strict TypeScript checks, the production build and eight Vitest unit and SQLite integration tests.
- Passed four Chromium tests against a production build and isolated database. Coverage includes idea conversion, drag-and-drop and native status changes, bulk deduplication, archive/restore, channel and engine CRUD, manual stage tracking, evidence entry, publishing dates, command search and mobile theme persistence.
- Reviewed desktop and mobile screenshots in dark and light modes.

## Later phases

P1–P5 remain on the [roadmap](ROADMAP.md). The UI labels their entry points by phase. P0 tracks manual stage states and dates. AI enrichment and script generation, versioned artifact approvals, TTS and alignment in the dashboard, package export, automated engine handoffs, background jobs and the publishing calendar require their corresponding phases.

## YouTube Analytics P0

The `/analytics` page connects the seeded Unwritten Stories profile. It shows the Google channel identity before confirmation, imports the upload inventory and a channel-wide daily report on demand, and preserves the last successful import during transient API errors. The dashboard displays unavailable dates explicitly. Disconnect clears the local cache before revocation and offers a retry if Google is unreachable.

### Local verification

- Applied the migration to isolated SQLite databases and to the local dashboard database. Prisma found no schema drift.
- Passed lint, typecheck, production build, 12 Vitest tests and 5 Chromium tests. The Analytics browser test uses mocked Google responses and Windows DPAPI, and checks the desktop and mobile flows. SQLite coverage includes repeated imports, missing days, quota errors, authorization expiry and cleanup after a failed revocation.

### Live setup

1. In the operator-owned Google Cloud project, enable **YouTube Data API v3** and **YouTube Analytics API**. Configure the OAuth consent screen and create a **Web application** OAuth client for this dashboard. If the app is in external Testing status, add the owner as a test user. Google can expire that refresh token after seven days.
2. Register the exact callback URL in the OAuth client. For the default dashboard port, use `http://127.0.0.1:3000/analytics/callback` and open the dashboard at `http://127.0.0.1:3000`. Use the configured port in both locations.
3. Set the following values in the dashboard's ignored `.env.local`. Copy the immutable channel ID from the Unwritten Stories account's [advanced channel settings](https://www.youtube.com/account_advanced). Use an OAuth client dedicated to this dashboard so Google revocation has the intended scope.

   ```dotenv
   YOUTUBE_OAUTH_CLIENT_ID=
   YOUTUBE_OAUTH_CLIENT_SECRET=
   YOUTUBE_OAUTH_REDIRECT_URI=http://127.0.0.1:3000/analytics/callback
   YOUTUBE_CHANNEL_ID=
   ```

4. Run `npm run db:migrate` in `dashboard/` and start the app under the Windows user who will operate it. The refresh token is encrypted with DPAPI CurrentUser in that user's local application data. SQLite stores the credential reference. Keep the app on loopback, and keep OAuth callback query strings out of any added proxy or access logging.
5. Open **Analytics**, select **Connect YouTube**, complete Google consent, and verify the name, thumbnail and channel ID before selecting **Confirm Unwritten Stories**. Refresh a completed Pacific date range of up to 28 days and compare the daily rows against the same dates and channel-wide filter in YouTube Studio. Restart the dashboard and repeat Refresh with the same Windows user to verify offline access. Exercise cancel, reconnect with the wrong channel and disconnect before advancing to P1.

### Phase boundary

P0 introduced the manual import and authorization checks. The dashboard rechecks channel ownership on sync and purges cached data after failed authorization or after the 30-day verification window. Apply the cache and authorization rules to any copies in local database backups.

The owner granted live consent for Unwritten Stories Animated. The first import saved seven uploads and 28 reporting days. Live refresh worked after restarting Content Studio under the same Windows account.

## YouTube Analytics P1

`/analytics` now includes Overview, Episodes and Discovery. Choose 7, 28, 90 or 365 reporting days, or apply a custom Pacific range and refresh to save its exact breakdowns. Overview uses equal adjacent periods and direct YouTube period averages. The daily chart and table show unavailable dates as gaps. Episodes and Discovery use YouTube's reported content types for format filters.

Manual refresh imports the most recent 28 days and the adjacent previous 28 before resuming older batches. Each batch persists its channel and video rows and checked dates together. SQLite keeps channel totals, video metrics and traffic sources independently. Saved briefs belong to P3.

### P1 verification

- Applied the additive migration to isolated SQLite databases and the local dashboard. It preserved the existing connection, all 28 imported dates and seven uploads. Prisma migration and schema agreed.
- Passed lint, typecheck, production build, 13 Vitest tests and five Chromium tests. Mocked coverage included interrupted backfill and resume, duplicate prevention, exact-range averages, missing days, format filters, profile edits and authorization cleanup. Reviewed desktop and mobile layouts.
- Backfilled 365 Pacific reporting days from December 22, 2025 through December 21, 2026. A repeat live refresh completed with no duplicate video daily keys. For November 24 through December 21, 2026, the channel matched Studio at 70 views and three subscribers. “My First Ever Youtube Video” matched at 37 views and three subscribers. Watch hours matched at Studio’s displayed precision.
- Verified that Google’s live `videoOnDemand` response appears under Long-form in all three views. Days without a returned Long-form row remain unavailable.

## YouTube Analytics P2

Run `npm run analytics:sync` from `dashboard/` to collect YouTube data from the command line. Run `npm run analytics:schedule` to install or update **Content Studio YouTube Sync** in Windows Task Scheduler. The action pins the dashboard database path and uses the same user's Windows-protected credentials.

The task runs every six hours while that Windows user is signed in. Start When Available handles missed scheduled starts, and the logon trigger catches up after shutdown or sign-out. The dashboard server and browser are optional for collection. Scheduled runs refresh uploads and recheck the latest seven available Pacific reporting days, then resume older gaps. Run records track channel days, video days, and channel, video and traffic period coverage. [Windows Task Scheduler logon types](https://learn.microsoft.com/en-us/windows/win32/taskschd/taskschedulerschema-logontype-principaltype-element)

Manual and scheduled runs claim the same expiring SQLite lease. An interrupted run can be reclaimed after five minutes. Transient Google errors retry up to three attempts. A known daily quota error pauses requests until Pacific midnight, and revoked authorization requires reconnection in Analytics.

### P2 verification

- The Windows time trigger started at 23:00:46 local time on December 24, 2026, with the dashboard server stopped before and after the run. Task Scheduler recorded result `0`, and SQLite recorded a completed `SCHEDULED` import. It refreshed seven uploads, verified coverage for 365 channel and video reporting days, and saved eight channel periods, four episode periods, and four traffic periods. The latest available Pacific reporting date was December 21, 2026. No duplicate video daily keys were present.
- Verified the six-hour interval, Start When Available and the same-user logon trigger. Isolated tests simulated missed runs, competing collectors, a dead lease, transient errors, quota exhaustion and revoked authorization. No Windows shutdown was needed for the simulation.
- Passed lint, typecheck, production build, 15 Vitest tests and five Chromium tests. Applied the migration in isolation and to the live dashboard database. Reviewed the updated status on desktop and mobile.

## YouTube Analytics P3

The **Reports** tab stores local daily, weekly and monthly briefs. Daily reports follow the latest complete Pacific reporting day. Weekly reports become due Monday at 8 AM in the workspace time zone and compare the previous Monday through Sunday with the week before. Monthly reports become due on the first at 8 AM and compare whole calendar months. The next successful sync catches up missed periods.

Reports show pending dates until YouTube has supplied the core coverage. Saved reports link to their source dates and videos. **Regenerate report** refreshes the same record and preserves the last saved version if revised data is incomplete. Monthly audience breakdowns display Google’s reported percentages when supplied. [YouTube Analytics channel reports](https://developers.google.com/youtube/analytics/channel_reports)

### P3 verification

- Applied the fifth migration to isolated databases and the live dashboard. The Windows task generated the December 21, 2026 daily report, December 14–20 weekly report, and November 2026 monthly report while the dashboard server was stopped.
- Opened all three after restarting the dashboard. The daily report showed four views and four recent uploads. The weekly report showed 28 views versus 24 the week before and listed four traffic sources. The monthly report showed zero views and no audience breakdown from YouTube.
- Regenerated the live monthly report under the same ID and verified three saved records with no duplicate channel, type and period keys. December 22–23 were still pending from YouTube.
- Passed lint, typecheck, production build, 17 Vitest tests and five Chromium tests. Covered delayed data, missed weeks and days, year and leap-month boundaries, preservation during incomplete regeneration, frequency filters and persistence across database reopen. Reviewed desktop and mobile.

## YouTube Analytics P4

Episode links are available in **Publishing** on Unwritten Stories YouTube productions. Enter the confirmed video ID, story name and episode number. The app verifies channel ownership with YouTube and enforces one production per video and one sequence per story. Unlinking retains the local story assignment. Removing an upload from the authorized inventory clears its link and cached analysis.

**Performance** compares linked productions from the same story and format at the first 7 and 28 complete Pacific reporting days. The publication day is shown separately. Analytics episode details also work for unlinked uploads. The requested retention curve shows approximate playback timestamps and highlights the sample nearest 30 seconds. [YouTube retention dimensions](https://developers.google.com/youtube/analytics/dimensions)

### P4 verification

- Applied the sixth migration to the isolated and live databases. Scheduled sync populated duration and privacy status for the live upload inventory.
- The live unlinked upload “My First Ever Youtube Video” returned the first seven complete days, December 7–13, 2026. The 28-day window was still pending. YouTube returned 100 retention samples, and the sample nearest 30 seconds mapped to approximately 0:29 on the 323-second video and produced a 29-second playback link.
- The isolated browser flow covers two productions in one story, duplicate video and sequence rejection, unlinking, an unlinked upload under 30 seconds, a video without a curve, and comparison and timestamp links. The live dashboard had no eligible production records to assign.
- Passed lint, typecheck, the production build, 18 Vitest tests and five Chromium tests. Prisma found no migration drift.

## YouTube Analytics P5

Editorial review appears below audience retention on episode details and linked production Performance pages. Content Studio shows fixed editorial questions at the nearest reported samples to 30 seconds and the midpoint. Each card identifies the episode, Pacific reporting dates and YouTube watch ratio, and links to the sample table and approximate playback timestamp. A checkpoint appears only when its sample and neighboring YouTube buckets are present. Overlapping checkpoints that resolve to the same playback second appear once. [YouTube retention dimensions](https://developers.google.com/youtube/analytics/dimensions)

The app uses existing authorized retention data and locally written questions. It displays the source measurements, sends no analytics data to an AI provider, and makes no script or idea changes. This follows the distinction between source data and app-authored guidance in the developer policies. [YouTube API Developer Policies](https://developers.google.com/youtube/terms/developer-policies)

### P5 verification

- On the live episode “My First Ever Youtube Video,” matched both cards to the retention table for December 6–22, 2026 (Pacific). The opening card shows 48% at approximately 0:29 and the midpoint card shows 12% at approximately 2:42. The playback links use 29 and 162 seconds respectively.
- Passed lint, typecheck, production build, 19 Vitest tests and five Chromium tests. Unit tests covered sparse and unordered samples, coincident checkpoints and short videos. Chromium checked episode and date attribution, original watch ratios, source and playback links, and suppression when YouTube returned no curve. Reviewed desktop and mobile layouts. Prisma found no migration drift.
