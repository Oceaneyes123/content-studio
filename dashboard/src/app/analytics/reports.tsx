import Link from "next/link";
import { Empty, Section } from "@/components/ui";
import { channelMetricsSchema, episodeMetricsSchema, trafficMetricsSchema } from "@/server/analytics/google";
import { episodeSorts, periodDays, type Period } from "@/server/analytics/period";
import type { analytics } from "@/server/analytics/runtime";

export type PeriodData = Awaited<ReturnType<typeof analytics.periodData>>;
export type EpisodeSort = typeof episodeSorts[number];
export const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

export function value(metric: number | bigint | null | undefined) {
  return metric == null ? "Unavailable" : number.format(metric);
}

export function watchHours(minutes: number | null | undefined) {
  return value(minutes == null ? minutes : minutes / 60);
}

export function Overview({ data, period, previous }: { data: PeriodData; period: Period; previous: Period }) {
  const current = channelMetricsSchema.safeParse(data.current?.channel).data;
  const prior = channelMetricsSchema.safeParse(data.prior?.channel).data;
  const days = periodDays(period);
  const byDay = new Map(data.daily.map((row) => [row.day, row]));
  const missing = days.length - data.daily.length;
  const maximum = Math.max(0, ...data.daily.map((row) => Number(row.views)));
  const metrics = [
    ["Views", value(current?.views), value(prior?.views)],
    ["Watch hours", watchHours(current?.estimatedMinutes), watchHours(prior?.estimatedMinutes)],
    ["Avg. view duration (s)", value(current?.averageViewSeconds), value(prior?.averageViewSeconds)],
    ["Subscribers gained", value(current?.subscribersGained), value(prior?.subscribersGained)],
    ["Subscribers lost", value(current?.subscribersLost), value(prior?.subscribersLost)],
  ];
  return <>
    <dl className="analytics-metrics">
      {metrics.map(([label, present, earlier]) => <div key={label}><dt>{label}</dt><dd>{present}</dd><dd>Previous {earlier}</dd></div>)}
    </dl>
    <p className="section-note">Previous period {previous.start} to {previous.end} (Pacific)</p>
    {!current && <p className="notice">The selected period summary is unavailable. Refresh to request it from YouTube.</p>}
    {current && !prior && <p className="notice">YouTube returned no comparable metrics for the previous period.</p>}
    <Section title="Daily views">
      {missing > 0 && <p className="section-note">{missing} of {days.length} reporting days have no saved row. Missing days appear as gaps.</p>}
      {data.daily.length > 0 ? <>
        <div className="analytics-chart" role="img" aria-label={`Daily views from ${period.start} to ${period.end}. Highest day ${number.format(maximum)} views. See daily metrics table for values.`}>
          {days.map((day) => {
            const row = byDay.get(day);
            return <div key={day} className="analytics-bar-track" aria-hidden title={day + " · " + value(row?.views)}>
              {row && <div className="analytics-bar" style={{ height: Number(row.views) / Math.max(1, maximum) * 100 + "%" }} />}
            </div>;
          })}
        </div>
        <div className="analytics-axis" aria-hidden><span>{period.start}</span><span>{period.end}</span></div>
      </> : <Empty title="No daily rows" detail="Refresh or try a range within the saved history." />}
      <details className="analytics-table-detail">
        <summary>Daily metrics table</summary>
        <div className="table-scroll" tabIndex={0} role="region" aria-label="Daily metrics">
          <table><thead><tr><th scope="col">Date (Pacific)</th><th scope="col">Views</th><th scope="col">Watch hours</th>
            <th scope="col">Avg. view (s)</th><th scope="col">Subscribers gained</th><th scope="col">Subscribers lost</th></tr></thead>
            <tbody>{days.map((day) => {
              const row = byDay.get(day);
              return <tr key={day}><th scope="row">{day}</th>{row ? <>
                <td>{value(row.views)}</td><td>{watchHours(row.estimatedMinutes)}</td><td>{value(row.averageViewSeconds)}</td>
                <td>{value(row.subscribersGained)}</td><td>{value(row.subscribersLost)}</td>
              </> : <td colSpan={5}>Unavailable</td>}</tr>;
            })}</tbody>
          </table>
        </div>
      </details>
    </Section>
  </>;
}

const types: Record<string, string> = {
  SHORTS: "Shorts", VIDEO_ON_DEMAND: "Long-form", LIVE_STREAM: "Live streams", STORY: "Stories",
};
const episodeColumns: [EpisodeSort, string][] = [
  ["title", "Title"], ["published", "Published"], ["views", "Views"], ["averagePercentage", "Avg. viewed"],
  ["estimatedMinutes", "Watch hours"], ["subscribersGained", "Subscribers gained"],
];
const date = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "America/Los_Angeles" });

export function Episodes({ data, sort, ascending, href, channelWide }: {
  data: PeriodData; sort: EpisodeSort; ascending: boolean; href: (values: Record<string, string>) => string; channelWide: boolean;
}) {
  const result = episodeMetricsSchema.safeParse(data.current?.episodes);
  if (!data.videos.length) return <Empty title="No uploads" detail="Refresh after the channel has uploaded a video." />;
  const reported = new Set(result.data?.map(({ videoId }) => videoId));
  const other = channelWide ? data.videos.filter(({ videoId }) => !reported.has(videoId)) : [];
  const inventory = new Map(data.videos.map((video) => [video.videoId, video]));
  const groups = Map.groupBy(result.data ?? [], ({ contentType }) => types[contentType] ?? "Format unavailable");
  return <>
    {!result.success ? <Empty title="No episode report saved" detail="Refresh to request the episode breakdown for these exact dates." /> :
      !result.data.length ? <Empty title="No episode metrics returned" detail="Try another date range or content format." /> :
        <p className="section-note">Episodes with metrics returned by YouTube for the selected period.</p>}
    {Array.from(groups).sort(([a], [b]) => a.localeCompare(b)).map(([format, rows]) => {
      const sorted = rows.flatMap((metrics) => {
        const video = inventory.get(metrics.videoId);
        return video ? [{ ...metrics, title: video.title, published: video.publishedAt.getTime() }] : [];
      }).sort((a, b) => {
        const order = sort === "title" ? a.title.localeCompare(b.title) : Number(a[sort]) - Number(b[sort]);
        return (ascending ? order : -order) || a.title.localeCompare(b.title);
      });
      return <Section title={format} key={format}>
        <div className="table-scroll" role="region" aria-label={format + " episodes"} tabIndex={0}>
          <table><thead><tr>{episodeColumns.map(([column, label]) =>
            <th key={column} scope="col" aria-sort={sort === column ? ascending ? "ascending" : "descending" : undefined}>
              <Link prefetch={false} href={href({ sort: column, direction: sort === column && ascending ? "desc" : "asc" })}>{label}{sort === column ? ascending ? " ↑" : " ↓" : ""}</Link>
            </th>)}</tr></thead>
            <tbody>{sorted.map((row) => <tr key={row.videoId + row.contentType}>
              <th scope="row"><Link href={`/analytics/episodes/${encodeURIComponent(row.videoId)}`}>{row.title}</Link></th>
              <td>{date.format(row.published)}</td><td>{value(row.views)}</td><td>{value(row.averagePercentage)}%</td>
              <td>{watchHours(row.estimatedMinutes)}</td><td>{value(row.subscribersGained)}</td>
            </tr>)}</tbody>
          </table>
        </div>
      </Section>;
    })}
    {other.length > 0 && <Section title="Uploads without period metrics">
      <ul className="analytics-report-list">{other.map((video) => <li key={video.videoId}>
        <Link className="analytics-link" href={`/analytics/episodes/${encodeURIComponent(video.videoId)}`}>{video.title}</Link>
      </li>)}</ul>
    </Section>}
  </>;
}

const referrers: Record<string, string> = {
  SUBSCRIBER: "Browse features", RELATED_VIDEO: "Suggested videos", YT_SEARCH: "YouTube Search",
  SHORTS: "Shorts feed", EXT_URL: "External", YT_CHANNEL: "Channel pages", NOTIFICATION: "Notifications",
  NO_LINK_OTHER: "Direct or unknown", YT_OTHER_PAGE: "Other YouTube features", PLAYLIST: "Playlists",
  END_SCREEN: "End screens", ADVERTISING: "YouTube advertising",
};
export function trafficSourceName(source: string) {
  return referrers[source] ?? source.toLowerCase().replaceAll("_", " ");
}

export function Discovery({ data }: { data: PeriodData }) {
  const result = trafficMetricsSchema.safeParse(data.current?.traffic);
  if (!result.success) return <Empty title="No discovery report saved" detail="Refresh to request traffic sources for these exact dates." />;
  if (!result.data.length) return <Empty title="No traffic sources returned" detail="Try another date range or content format." />;
  return <Section title="Traffic sources">
    <p className="section-note">Browse features represents referrals from YouTube home and subscription feeds.</p>
    <div className="table-scroll" role="region" aria-label="Traffic sources" tabIndex={0}>
      <table><thead><tr><th scope="col">Source</th><th scope="col">Views</th><th scope="col">Watch hours</th></tr></thead>
        <tbody>{result.data.toSorted((a, b) => b.views - a.views).map((row) => <tr key={row.source}>
          <th scope="row">{trafficSourceName(row.source)}</th>
          <td>{value(row.views)}</td><td>{watchHours(row.estimatedMinutes)}</td>
        </tr>)}</tbody>
      </table>
    </div>
  </Section>;
}
