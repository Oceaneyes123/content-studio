# YouTube Analytics for Unwritten Stories

Build an Analytics page in the existing local Content Studio dashboard. Start with the seeded channel `unwritten-stories`. The page should answer three questions even when the browser was closed during collection.

1. How did the channel perform compared with the previous period?
2. Which episodes attracted viewers, held attention and gained subscribers?
3. Where did viewers leave a story, and what should the editor review?

Only YouTube is in scope. Exclude GA4, Facebook, Bakit Nga Ba, TikTok, revenue, publishing permissions and external report delivery. Complete each phase before starting the next.

## Page and operator flow

Add **Analytics** to the dashboard navigation at `/analytics`. Show the connected channel name and ID, selected dates, **Refresh**, last successful sync and latest available reporting date. Default to the latest 28 available reporting days. Offer 7, 28, 90 and 365 days plus custom dates.

| View | What the operator sees |
| --- | --- |
| Overview | Views, watch hours, average view duration, subscribers gained and lost, previous-period values and a daily trend chart |
| Episodes | Sortable video table with title, publish date, views, average percentage viewed, watch time and subscribers gained |
| Discovery | Browse, suggested videos, YouTube Search and other traffic sources as reported by YouTube |
| Reports | Saved briefs by period with source dates, episode links and coverage warnings |
| Episode detail | Publication comparisons, retention curve, opening review and linked production when available |

Keep short-form and long-form results separate using YouTube's content type where supported. Label channel-wide totals clearly. Preserve the last successful data during errors. Distinguish initial loading, no uploads, unavailable metrics, stale results and expired authorization. Show a concrete recovery action for each failure.

## P0 · Connect and prove the data path

- Create a Google Cloud project or use an existing operator-owned project. Enable YouTube Data API v3 and YouTube Analytics API. Configure a web OAuth client with the exact local callback URL for the dashboard's configured port.
- Request only `youtube.readonly` and `yt-analytics.readonly` with offline access. Validate OAuth state and granted scopes. Keep the client secret server-side and the refresh token in Windows Credential Manager or an equivalent OS-protected store available to the scheduled user. Never log credentials or authorization codes.
- Call `channels.list(mine=true)`. Display the returned name, thumbnail and immutable YouTube ID. Require the operator to confirm Unwritten Stories before binding. Reject mismatched IDs on reconnect or sync.
- Fetch the uploads playlist, paginate video metadata and manually import a small daily report. Validate supported query combinations against the live channel before expanding the import.
- Provide reconnect and disconnect controls. On disconnect stop jobs for the connection, revoke access, remove credentials and purge associated API data and saved reports. Preserve local production records. Apply YouTube's authorization rechecks, refresh and deletion rules to cached data and reports.

**Exit check** — Confirm the correct account, restart the app, refresh without signing in again and reconcile a completed date range against YouTube Studio. Verify cancellation, wrong-channel selection and disconnect.

## P1 · Historical dashboard

Use the existing Next.js, strict TypeScript, Prisma and SQLite stack. Put server-side API calls and persistence in one module shared by manual and scheduled sync. Validate inputs with Zod. Use Prisma transactions for related writes and sanitized audit entries.

| Proposed record | Identity and purpose |
| --- | --- |
| AnalyticsConnection | Stable local Channel ID, unique YouTube channel ID, credential reference and authorization state |
| YouTubeVideo | Connection and YouTube video ID, title, publish time and available format metadata |
| ChannelDailyMetric | Connection, Pacific reporting date and content filter |
| VideoDailyMetric | Connection, video ID and Pacific reporting date |
| AnalyticsSyncRun | Connection, trigger, requested dates, coverage, status and sanitized error |
| AnalyticsReport | Connection, report type, period, generation time and saved content |

Link the connection directly to `Channel`. The current channel editor recreates `PlatformAccount` rows on save. Editing a profile must preserve its connection.

- Backfill up to 365 days in resumable batches. Prioritize the latest 28 days and the preceding 28 days. Fetch channel, video and traffic-source reports separately. Cache breakdowns by exact period and filter.
- Use YouTube reporting days in Pacific time. Compare equal-length adjacent periods ending on the latest available common date. Mark incomplete history and missing rows explicitly. Never substitute zero for missing data.
- Request period averages directly from YouTube. Avoid averaging daily averages or summing video-level subscriber counts to reconstruct channel totals. Keep channel totals independent of ranked video lists.
- Implement Overview, Episodes and Discovery. Read saved data on page load. Use a table alternative for charts and accessible controls on mobile.

**Exit check** — Repeat the import without duplicate rows. Verify date boundaries, missing days, period averages and profile edits. Compare a channel range and one episode with the same filters in Studio.

## P2 · Automatic collection

- Add a dashboard CLI command using the same sync service, database path and Windows user as the app. Register it with Windows Task Scheduler every six hours, with missed runs enabled. The browser and Next.js server can stay closed. A powered-off PC catches up on its next available run.
- Refresh uploads and recent statistics each run. Requery the latest seven reporting days daily for revisions and resume any gaps since the last successful import. Record coverage separately for each report type.
- Prevent overlapping manual and scheduled runs with a recoverable database lease. Upsert batches and advance checkpoints only after successful writes. Retry transient failures with bounded backoff. Pause on quota exhaustion or revoked access and surface the next action.

**Exit check** — Run with the dashboard closed. Simulate a missed run, simultaneous refresh, quota error and interrupted import. Verify recovery without duplicates or loss of prior results.

## P3 · Saved reports

Generate reports locally after sync. Proposed schedule uses the operator's local clock and Pacific dates for the underlying data. Run due reports on the first successful sync after their scheduled time.

| Frequency | Coverage and content |
| --- | --- |
| Daily | Latest available day, channel metrics, leading episodes and recent uploads |
| Monday from 8 AM | Previous Monday through Sunday alongside the preceding week, traffic sources and older episodes still drawing views |
| First day of the month from 8 AM | Previous calendar month alongside the prior month, audience breakdowns where available and episode rankings |

Wait for complete core coverage before finalizing each period. Show pending dates when YouTube lags. Save one report per channel, type and period. Allow regeneration after revisions. Use factual templates and link each observation to its underlying dates and video.

**Exit check** — Test delayed data, month and year boundaries, missed schedules and repeat runs. Verify report history persists across restarts.

## P4 · Story and episode analysis

- Link a video to a production by confirmed YouTube video ID. Validate ownership and prevent duplicate assignments. Allow unlinking. Group episodes by explicitly assigned story and sequence, independent of video titles.
- Compare episodes at equivalent ages. Show the first 7 and 28 complete reporting days when available. Label the partial publication day separately. Only show the first 24 hours if an exact source supports it.
- Query retention per video on demand. Map the API's elapsed-video ratios to approximate timestamps using video duration. Highlight the sample nearest 30 seconds when supported and link back to playback. Show unavailable states for short videos or insufficient data.
- Add a Performance tab to linked productions. Show episode comparisons within the same story and format.

**Exit check** — Verify two episodes from one story, an unlinked upload, a video under 30 seconds and a missing retention curve. Confirm timestamps against playback.

## P5 · Editorial review

Review YouTube's current data-use restrictions before implementing recommendations or sending any data to an AI provider. Start with review prompts grounded in observed evidence. For example, ask the editor to inspect the scene at a specific retention dip. Avoid causal claims, invented scores and automatic changes to scripts or ideas.

**Exit check** — Every prompt identifies the source episode, period and supporting observation. Suppress unsupported conclusions when evidence is sparse.

## Verification and delivery

For each phase, test migrations on an isolated SQLite database. Add focused Vitest tests with mocked Google responses and SQLite integration checks. Run `npm run lint`, `npm run typecheck` and `npm test` in `dashboard/`. For browser changes run `npm run build` and `npm run test:e2e`, then review desktop and mobile layouts. Keep live OAuth checks separate from automated tests. Record results and remaining limitations in [implementation status](docs/IMPLEMENTATION_STATUS.md).

The first usable release ends at P3. Live verification requires the channel owner's Google consent. No Google credentials belong in the repository.

## Google references

- [OAuth web flow and offline access](https://developers.google.com/identity/protocols/oauth2/web-server)
- [Channel identity and uploads](https://developers.google.com/youtube/v3/docs/channels/list)
- [Supported YouTube Analytics channel reports](https://developers.google.com/youtube/analytics/channel_reports)
- [Report availability and query parameters](https://developers.google.com/youtube/analytics/reference/reports/query)
- [Reporting dates and retention dimensions](https://developers.google.com/youtube/analytics/dimensions)
- [YouTube API developer policies](https://developers.google.com/youtube/terms/developer-policies)
