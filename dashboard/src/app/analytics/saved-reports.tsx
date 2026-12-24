import Link from "next/link";
import { StudioForm } from "@/components/form";
import { Empty, Section } from "@/components/ui";
import type { AnalyticsReportType } from "@/generated/prisma/client";
import { addDays, type Period } from "@/server/analytics/period";
import { reportComparison, reportLabels, reportTypes } from "@/server/analytics/report-calendar";
import { missingDaysSchema, reportContentSchema } from "@/server/analytics/saved-reports";
import type { analytics } from "@/server/analytics/runtime";
import { refreshYouTube } from "./actions";
import { trafficSourceName, value, watchHours } from "./reports";

type History = Awaited<ReturnType<typeof analytics.reportHistory>>;
const dateTime = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Los_Angeles" });

function dateLabel(period: Period) {
  return period.start === period.end ? period.start : `${period.start} to ${period.end}`;
}

function sourceLink({ start, end }: Period, view = "overview") {
  return "/analytics?" + new URLSearchParams({ view, days: "custom", start, end }).toString();
}

export function SavedReports({ history, type, index, latest, yesterday, canRefresh }: {
  history: History; type?: AnalyticsReportType; index: number; latest?: string; yesterday: string; canRefresh: boolean;
}) {
  const { entries, report, hasNext } = history;
  const href = (page: number, id?: string) => "/analytics?" + new URLSearchParams({
    view: "reports", ...(type && { reportType: type }), ...(page > 0 && { reportPage: String(page) }), ...(id && { reportId: id }),
  }).toString();
  const missing = missingDaysSchema.safeParse(report?.pendingDays).data ?? [];
  const content = reportContentSchema.safeParse(report?.content).data;
  const titles = new Map(history.videos.map(({ videoId, title }) => [videoId, title]));
  const prior = report ? reportComparison(report.type, report) : null;
  const videoLink = (id: string) => <a href={`https://www.youtube.com/watch?v=${encodeURIComponent(id)}`}>{titles.get(id) ?? "YouTube video"}</a>;
  const episodes = (rows: NonNullable<typeof content>["episodes"], noRows: string) => rows.length ?
    <ol className="analytics-report-list">{rows.map((row) => <li key={row.videoId + row.contentType}>
      {videoLink(row.videoId)} <span className="muted">· {value(row.views)} views · {watchHours(row.estimatedMinutes)} watch hours</span>
    </li>)}</ol> : <p className="section-note">{noRows}</p>;

  return <>
    {latest && latest < yesterday && <p className="notice">Daily data pending for {dateLabel({ start: addDays(latest, 1), end: yesterday })} (Pacific).</p>}
    <div className="analytics-report-layout">
      <Section title="Report history">
        <nav className="tabs" aria-label="Report frequency">
          <Link href="/analytics?view=reports" aria-current={!type ? "page" : undefined}>All</Link>
          {reportTypes.map((item) => <Link key={item} href={`/analytics?view=reports&reportType=${item}`}
            aria-current={type === item ? "page" : undefined}>{reportLabels[item]}</Link>)}
        </nav>
        {entries.length ? <ul className="analytics-report-links">{entries.map((entry) => <li key={entry.id}>
          <Link href={href(index, entry.id)} aria-current={entry.id === report?.id ? "page" : undefined}>
            <strong>{reportLabels[entry.type]}</strong><span>{dateLabel(entry)}</span>
            <small>{entry.status === "SAVED" ? "Saved" : "Pending"}</small>
          </Link>
        </li>)}</ul> : <Empty title="No reports on this page" detail="Reports are saved after a successful refresh when the required dates are available." />}
        {(index > 0 || hasNext) && <nav className="actions" aria-label="Report history pages">
          {index > 0 && <Link className="button" href={href(index - 1)}>Newer</Link>}
          {hasNext && <Link className="button" href={href(index + 1)}>Older</Link>}
        </nav>}
        {canRefresh && <StudioForm action={refreshYouTube} label="Refresh analytics" variant="secondary" />}
      </Section>
      {report && <Section title={reportLabels[report.type] + " report"}>
        <p className="section-note"><Link className="analytics-link" href={sourceLink(report)}>{dateLabel(report)} (Pacific)</Link> · Channel-wide</p>
        {report.generatedAt && <p className="section-note">Saved <time dateTime={report.generatedAt.toISOString()}>{dateTime.format(report.generatedAt)} Pacific</time></p>}
        {!content ? <>
          <p className="notice">{report.waitingFor === "totals" ? "YouTube has not returned the complete period totals." :
            report.waitingFor === "source" ? "YouTube did not complete the source report. Retry after the next sync." :
            "Waiting for complete YouTube coverage."}</p>
          {missing.length > 0 && <details className="analytics-table-detail">
            <summary>Pending dates ({missing.length})</summary>
            <p>{missing.join(", ")} (Pacific)</p>
          </details>}
        </> : <>
          <h3>Channel performance</h3>
          <div className="table-scroll" role="region" aria-label="Report channel performance" tabIndex={0}>
            <table><thead><tr>
              <th scope="col">Metric</th><th scope="col"><Link href={sourceLink(report)}>Report period</Link></th>
              {prior && <th scope="col"><Link href={sourceLink(prior)}>{dateLabel(prior)}</Link></th>}
            </tr></thead><tbody>{[
              ["Views", value(content.current.views), value(content.previous?.views)],
              ["Watch hours", watchHours(content.current.estimatedMinutes), watchHours(content.previous?.estimatedMinutes)],
              ["Avg. view duration (s)", value(content.current.averageViewSeconds), value(content.previous?.averageViewSeconds)],
              ["Subscribers gained", value(content.current.subscribersGained), value(content.previous?.subscribersGained)],
              ["Subscribers lost", value(content.current.subscribersLost), value(content.previous?.subscribersLost)],
            ].map(([label, current, previous]) => <tr key={label}><th scope="row">{label}</th><td>{current}</td>{prior && <td>{previous}</td>}</tr>)}</tbody></table>
          </div>
          <h3><Link className="analytics-link" href={sourceLink(report, "episodes")}>Leading episodes</Link></h3>
          {episodes(content.episodes, "YouTube returned no episode views for this period.")}
          {report.type === "DAILY" && <>
            <h3>Uploads in the seven days through {report.end}</h3>
            {content.uploads.length ? <ul className="analytics-report-list">{content.uploads.map((id) => <li key={id}>{videoLink(id)}</li>)}</ul> :
              <p className="section-note">No uploads in this window.</p>}
          </>}
          {report.type === "WEEKLY" && <>
            <h3>Older episodes with views this week</h3>
            {episodes(content.olderEpisodes, "YouTube returned no views on episodes published before this week.")}
            <h3><Link className="analytics-link" href={sourceLink(report, "discovery")}>Traffic sources</Link></h3>
            {content.traffic?.length ? <ul className="analytics-report-list">{content.traffic.toSorted((a, b) => b.views - a.views).map((row) =>
              <li key={row.source}>{trafficSourceName(row.source)} <span className="muted">· {value(row.views)} views</span></li>)}</ul> :
              <p className="section-note">YouTube did not return traffic sources for these dates.</p>}
          </>}
          {report.type === "MONTHLY" && <>
            <h3>Audience by age and gender</h3>
            {content.audience?.length ? <ul className="analytics-report-list">{content.audience.map((row) =>
              <li key={row.ageGroup + row.gender}>{row.ageGroup.replace(/^age/, "")}, {row.gender.replaceAll("_", " ")} · {value(row.viewerPercentage)}%</li>)}</ul> :
              <p className="section-note">YouTube did not return an audience breakdown for these dates.</p>}
          </>}
        </>}
        {canRefresh && <StudioForm key={report.id} action={refreshYouTube} variant="secondary"
          label={report.status === "SAVED" ? "Regenerate report" : "Retry report"}>
          <input type="hidden" name="reportId" value={report.id} />
        </StudioForm>}
      </Section>}
    </div>
  </>;
}
