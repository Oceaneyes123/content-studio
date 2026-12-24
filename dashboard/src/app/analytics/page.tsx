import Image from "next/image";
import { cookies } from "next/headers";
import { z } from "zod";
import { StudioForm } from "@/components/form";
import { Empty, Heading, Section, Tabs } from "@/components/ui";
import { googleConfig, messages, type Notice } from "@/server/analytics/google";
import { analytics, pendingCookie, vault } from "@/server/analytics/runtime";
import { episodeSorts, formatLabels, formats, importIsStale, periodFor, periodInput, presets, previousPeriod, reportingYesterday, views } from "@/server/analytics/period";
import { reportTypes } from "@/server/analytics/report-calendar";
import { cancelYouTube, confirmYouTube, connectYouTube, disconnectYouTube, refreshYouTube } from "./actions";
import { PeriodControls } from "./period-controls";
import { Discovery, Episodes, Overview } from "./reports";
import { SavedReports } from "./saved-reports";

const successNotices = new Set<Notice>(["connected", "cancelled", "disconnected"]);
const googleConnections = "https://myaccount.google.com/connections";
const labels = { overview: "Overview", episodes: "Episodes", discovery: "Discovery", reports: "Reports" };
const contents = formats.map((format) => [format, formatLabels[format]] as const);

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const { notice: param } = query;
  const notice = typeof param === "string" && Object.hasOwn(messages, param) ? param as Notice : null;
  const config = googleConfig();
  const supported = process.platform === "win32" && !!process.env.LOCALAPPDATA;
  const connection = await analytics.snapshot();
  if (supported) await vault.clearExpiredPending().catch(() => undefined);
  const ref = z.uuid().safeParse((await cookies()).get(pendingCookie)?.value);
  const pending = ref.success && supported ? await vault.pending(ref.data).catch(() => null) : null;
  const connected = connection?.state === "ACTIVE";
  const latest = connection?.dailyMetrics[0]?.day;
  const yesterday = reportingYesterday();
  let selection = periodInput({}, yesterday);
  let badPeriod = false;
  try {
    selection = periodInput(query, yesterday);
  } catch {
    badPeriod = true;
  }
  const viewResult = z.enum(views).safeParse(query.view);
  const view = viewResult.success ? viewResult.data : "overview";
  const reportType = z.enum(reportTypes).safeParse(query.reportType).data;
  const reportPage = z.coerce.number().int().min(0).max(10000).safeParse(query.reportPage).data ?? 0;
  const reportId = z.cuid().safeParse(query.reportId).data;
  const sortResult = z.enum(episodeSorts).safeParse(query.sort);
  const sort = sortResult.success ? sortResult.data : "views";
  const selected = latest && !badPeriod ? periodFor(selection, latest) : null;
  const previous = selected ? previousPeriod(selected) : null;
  const data = connected && view !== "reports" && selected && previous ? await analytics.periodData(selected, previous, selection.format) : null;
  const reportHistory = connected && view === "reports" ? await analytics.reportHistory(reportType, reportPage, reportId) : null;
  const currentRun = connection?.syncRuns[0];
  const href = (values: Record<string, string>) => "/analytics?" + new URLSearchParams({
    ...selection, view, ...values,
  }).toString();

  return <>
    <Heading title="Analytics" description="YouTube · Unwritten Stories" />
    {notice && <p className="notice" role={successNotices.has(notice) ? "status" : "alert"}>{messages[notice]}{" "}
      {(notice === "revoke" || notice === "revokeMissing") && <a className="analytics-link" href={googleConnections}>Google Account connections</a>}
    </p>}
    {pending && <Section title="Confirm YouTube channel" className="form-section">
      <ChannelIdentity title={pending.channel.title} id={pending.channel.youtubeChannelId} thumbnail={pending.channel.thumbnailUrl} />
      <p className="section-note">Confirm this is the Unwritten Stories channel you want to connect.</p>
      <div className="actions">
        <StudioForm action={confirmYouTube} label="Confirm Unwritten Stories" />
        <StudioForm action={cancelYouTube} label="Cancel" variant="secondary" />
      </div>
    </Section>}
    <Section title="YouTube connection" className="form-section">
      {connected && <ChannelIdentity title={connection.title ?? "Unwritten Stories"} id={connection.youtubeChannelId} thumbnail={connection.thumbnailUrl} />}
      {!supported && <p className="section-note">YouTube connection requires a Windows user profile for protected credential storage.</p>}
      {!config && <p className="section-note">{messages.setup}</p>}
      {!connection && !pending && config && supported && <Empty title="YouTube is disconnected" detail="Connect the channel to import its uploads and daily metrics." />}
      {connection?.state === "EXPIRED" && <p className="section-note">{messages.expired}</p>}
      {connection?.state === "DISCONNECTING" && <p className="section-note">Cached data was deleted. Retry Disconnect to finish revoking access.</p>}
      {connected && <dl className="details">
        <dt>Last successful sync</dt><dd>{connection.lastSuccessfulSync ? <time dateTime={connection.lastSuccessfulSync.toISOString()}>
          {new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Los_Angeles" }).format(connection.lastSuccessfulSync)} Pacific
        </time> : "No import saved"}</dd>
        <dt>Latest reporting day</dt><dd>{latest ? <time dateTime={latest}>{latest}</time> : "Unavailable"}</dd>
        {connection.lastSuccessfulSync && <><dt>Uploads</dt><dd>{connection._count.videos || "No uploads returned"}</dd></>}
        {currentRun?.status === "COMPLETED" && <><dt>Latest refresh</dt><dd>{currentRun.trigger === "SCHEDULED" ? "Scheduled" : "Manual"}</dd></>}
      </dl>}
      {connected && !connection.verifiedAt && <p className="section-note">The authorization check is overdue. Refresh to verify the connection and import current data.</p>}
      {connected && connection.quotaPausedUntil && connection.quotaPausedUntil > new Date() &&
        <p className="notice">YouTube quota refreshes at midnight Pacific. The next scheduled run after midnight can resume collection.</p>}
      {connected && connection.lastSuccessfulSync && importIsStale(connection.lastSuccessfulSync) &&
        <p className="section-note">This import is more than two days old. Refresh to check for updates.</p>}
      <div className="actions">
        {!pending && config && supported && connection?.state !== "DISCONNECTING" &&
          <StudioForm action={connectYouTube} label={connection ? "Reconnect YouTube" : "Connect YouTube"} variant={connected ? "secondary" : "primary"} />}
        {connection && supported && <StudioForm action={disconnectYouTube} label={connection.state === "DISCONNECTING" ? "Retry Disconnect" : "Disconnect"}
          variant="danger" confirm="Disconnect YouTube, revoke Google access and delete the dashboard’s YouTube cache? Local productions and uploads on YouTube stay in place." />}
      </div>
    </Section>
    {connected && <>
      <Tabs current={view} items={views.map((id) => ({ id, label: labels[id], href: href({ view: id }) }))} />
      {reportHistory ? <SavedReports history={reportHistory} type={reportType} index={reportPage}
        latest={latest} yesterday={yesterday} canRefresh={Boolean(config && supported)} /> : <>
      <div className="analytics-toolbar">
        <PeriodControls key={href({})} selection={selection} view={view} presets={presets} contents={contents} />
        {config && supported && <StudioForm action={refreshYouTube} label="Refresh">
          {Object.entries(selection).map(([key, entry]) => <input key={key} name={key} type="hidden" value={entry} />)}
        </StudioForm>}
      </div>
      {badPeriod && <p className="notice" role="alert">{messages.dates}</p>}
      {currentRun?.status === "FAILED" && <p className="notice" role="alert">Last refresh was incomplete.{" "}
        {currentRun.error && Object.hasOwn(messages, currentRun.error) ? messages[currentRun.error as Notice] : "Refresh to resume the saved history."}</p>}
      {currentRun?.status === "RUNNING" && <p className="notice">{connection.syncLeaseUntil && connection.syncLeaseUntil > new Date()
        ? `YouTube refresh in progress. ${currentRun.channelDays} channel days and ${currentRun.videoDays} video days checked.`
        : "The previous refresh was interrupted. The next refresh will resume the saved history."}</p>}
      {selected && data && previous ? <>
        <p className="section-note">{selected.start} to {selected.end} (Pacific) · {formatLabels[selection.format]} · YouTube Analytics</p>
        {selection.days === "custom" && selection.end > selected.end &&
          <p className="notice">YouTube has reported through {selected.end}. This comparison uses the available part of your range.</p>}
        {view === "overview" && <Overview data={data} period={selected} previous={previous} />}
        {view === "episodes" && <Episodes data={data} sort={sort} ascending={query.direction === "asc"} href={href} channelWide={selection.format === "ALL"} />}
        {view === "discovery" && <Discovery data={data} />}
      </> : !badPeriod && (latest ? <Empty title="Reporting dates pending" detail={messages.reportingLag} /> :
        <Empty title="No daily report saved" detail="Select Refresh to import the channel’s first daily report." />)}
      </>}
    </>}
  </>;
}

function ChannelIdentity({ title, id, thumbnail }: { title: string; id: string; thumbnail: string | null }) {
  return <div className="analytics-identity">
    {thumbnail && <Image src={thumbnail} alt="" width={44} height={44} unoptimized referrerPolicy="no-referrer" />}
    <div><strong>{title}</strong><div><code>{id}</code></div></div>
  </div>;
}
