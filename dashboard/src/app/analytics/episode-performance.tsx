import Link from "next/link";
import { Field, StudioForm } from "@/components/form";
import { Empty, Section } from "@/components/ui";
import { publicationSchema, publicationWindows, retentionSchema, timedSamples, watchLink } from "@/server/analytics/episodes";
import { reviewCheckpoints } from "@/server/analytics/episode-review";
import type { episodeAnalytics } from "@/server/analytics/runtime";
import { linkEpisode, loadEpisodeMetrics, loadEpisodeRetention, unlinkEpisode } from "./episode-actions";
import { value, watchHours } from "./reports";
import { SceneManifestForm } from "./scene-manifest-form";
import { SceneInspector, type SceneState } from "./scene-inspector";
import { removeSceneMap } from "./episode-actions";

type ProductionData = Awaited<ReturnType<typeof episodeAnalytics.production>>;
type Video = NonNullable<ProductionData["video"]>;
type Publication = NonNullable<ReturnType<typeof publicationSchema.safeParse>["data"]>[number]["metrics"];
const ageLabels = { 0: "Publication day (may be partial)", 7: "First 7 complete days", 28: "First 28 complete days" };
const clock = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Los_Angeles" });

export function EpisodePublishing({ productionId, data }: { productionId: string; data: ProductionData }) {
  return <Section title="YouTube episode" className="form-section">
    {data.video ? <p className="section-note">Linked to <Link className="analytics-link" href={`/analytics/episodes/${data.video.videoId}`}>{data.video.title}</Link>.</p> :
      <p className="section-note">No YouTube video linked. Use the video ID shown in <Link className="analytics-link" href="/analytics?view=episodes">Analytics → Episodes</Link>.</p>}
    <StudioForm action={linkEpisode.bind(null, productionId)} label="Save episode link">
      <div className="form-grid">
        <Field name="videoId" label="YouTube video ID" value={data.video?.videoId} required />
        <Field name="story" label="Story name" value={data.assignment?.story} required />
        <Field name="sequence" label="Episode number" type="number" value={data.assignment?.sequence} required />
      </div>
      {data.video?.productionLink?.sceneMap && <><input type="hidden" name="mapId" value={data.video.productionLink.sceneMap.id} /><p><label><input type="checkbox" name="removeMap" /> If changing videos, delete the existing confirmed map and its local notes.</label></p></>}
    </StudioForm>
    {data.video && <><StudioForm action={unlinkEpisode.bind(null, productionId)} label="Unlink video" variant="secondary">{data.video.productionLink?.sceneMap && <><input type="hidden" name="mapId" value={data.video.productionLink.sceneMap.id} /><label><input type="checkbox" name="removeMap" required /> Delete the confirmed scene map and its local notes when unlinking.</label></>}</StudioForm>
      <h3>Published-cut scene map</h3><p>Upload the exact final edit. Estimated drafts do not establish published timing.</p><SceneManifestForm productionId={productionId} videoId={data.video.videoId} mapId={data.video.productionLink?.sceneMap?.id ?? null} />
      {data.video.productionLink?.sceneMap && <StudioForm action={removeSceneMap.bind(null, productionId, data.video.productionLink.sceneMap.id)} label="Remove scene map" variant="danger"><label><input type="checkbox" name="removeConfirmed" required /> Delete the confirmed scene map and all its local notes.</label></StudioForm>}</>}
  </Section>;
}

function Metrics({ metrics }: { metrics: Publication }) {
  if (!metrics) return <>Unavailable</>;
  return <>{value(metrics.views)} views · {watchHours(metrics.estimatedMinutes)} hours
    <small>{value(metrics.averagePercentage)}% viewed · {value(metrics.subscribersGained)} subscribers gained</small></>;
}

function publicationFor(video: Video, latest: string | null) {
  const saved = publicationSchema.safeParse(video.analysis?.publication).data;
  return publicationWindows(video.publishedAt).map((period) => {
    const row = saved?.find((entry) => entry.age === period.age && entry.start === period.start && entry.end === period.end);
    return { ...period, row, pending: !latest || period.end > latest };
  });
}

function timeLabel(seconds: number) {
  const rounded = Math.round(seconds);
  return Math.floor(rounded / 60) + ":" + String(rounded % 60).padStart(2, "0");
}

function Retention({ video, latest, inspectHref }: { video: Video; latest: string | null; inspectHref: (ratio: number) => string }) {
  const duration = video.durationSeconds;
  const saved = retentionSchema.safeParse(video.analysis?.retention).data;
  const { points, opening } = duration && saved ? timedSamples(saved.samples, duration) : { points: [], opening: null };
  const max = Math.max(1, ...points.map((point) => point.watchRatio));
  const x = (ratio: number) => ratio * 100 + "%";
  const y = (ratio: number) => (1 - ratio / max) * 100 + "%";
  const curve = points.map((point) => x(point.elapsedRatio) + " " + y(point.watchRatio)).join(", ");
  const playback = (seconds: number) => watchLink(video.videoId, Math.min(Math.round(seconds), Math.ceil(duration!) - 1));
  const blocked = duration == null ? "Video duration is unavailable. Refresh Analytics to check the upload metadata." :
    duration < 30 ? "This video is under 30 seconds. A 30-second retention sample is unavailable." :
      !latest || publicationWindows(video.publishedAt)[0].start > latest ? "YouTube has not reported through this video’s publication date yet." : null;
  const evidenceId = saved ? `retention-samples-${saved.start}-${saved.end}` : undefined;
  const prompts = !blocked && duration && saved && latest && saved.start <= saved.end && saved.end <= latest
    ? reviewCheckpoints(points, duration) : [];
  return <><Section title="Audience retention">
    {blocked ? <Empty title="Retention unavailable" detail={blocked} /> :
      <StudioForm action={loadEpisodeRetention.bind(null, video.videoId)} label={saved ? "Refresh retention" : "Load retention"} variant="secondary" />}
    {!blocked && saved && <>
      <p className="section-note">YouTube source dates {saved.start} to {saved.end} (Pacific).</p>
      {points.length < 2 ? <Empty title="No retention curve returned" detail="YouTube may have insufficient data for this video. Check again after more views are reported." /> : <>
        {opening && <p className="notice"><strong>Sample nearest 30 seconds</strong> ·{" "}
          <a className="analytics-link" href={playback(opening.seconds)}>≈ {timeLabel(opening.seconds)}</a> · {value(opening.watchRatio * 100)}%</p>}
        <div className="retention-plot" role="img" aria-label="Audience watch ratio by video timestamp. See samples table for exact values.">
          <div className="retention-fill" style={{ clipPath: `polygon(${x(points[0].elapsedRatio)} 100%, ${curve}, ${x(points.at(-1)!.elapsedRatio)} 100%)` }} />
          {opening && <i aria-hidden style={{ left: x(opening.elapsedRatio), top: y(opening.watchRatio) }} />}
        </div>
        <div className="analytics-axis" aria-hidden><span>0:00</span><span>{timeLabel(duration!)}</span></div>
        <p className="section-note">Timestamps are approximate. Replays can produce watch ratios above 100%.</p>
        <details id={evidenceId} className="analytics-table-detail"><summary>Retention samples</summary>
          <div className="table-scroll" role="region" aria-label="Retention samples" tabIndex={0}>
            <table><thead><tr><th scope="col">Playback timestamp</th><th scope="col">Watch ratio</th></tr></thead>
              <tbody>{points.map((point) => <tr key={point.elapsedRatio}>
                <th scope="row"><a href={playback(point.seconds)}>≈ {timeLabel(point.seconds)}</a>{point === opening && " · Nearest 30s"}</th>
                <td>{value(point.watchRatio * 100)}% · <Link href={inspectHref(point.elapsedRatio)}>Inspect scene</Link></td>
              </tr>)}</tbody></table>
          </div>
        </details>
      </>}
    </>}
  </Section>
  {!blocked && saved && <Section title="Editorial review">
    {prompts.length === 0 ? <Empty title="No review prompt available" detail="YouTube did not return enough nearby retention samples for these review points." /> : <>
      <p className="section-note">Content Studio review prompts with source measurements from YouTube Analytics.</p>
      <div className="editorial-review-prompts">{prompts.map(({ id, title, question, point }) => <article key={id}
        className="editorial-review-prompt" aria-labelledby={`editorial-review-${id}`}>
        <h3 id={`editorial-review-${id}`}>{title}</h3>
        <p>{question}</p>
        <dl className="details">
          <dt>Episode</dt><dd><Link href={`/analytics/episodes/${video.videoId}`}>{video.title}</Link></dd>
          <dt>Reporting period</dt><dd>{saved.start} to {saved.end} (Pacific)</dd>
          <dt>YouTube observation</dt><dd>{value(point.watchRatio * 100)}% watch ratio at approximately {timeLabel(point.seconds)}</dd>
        </dl>
        <div className="actions">
          <a className="analytics-link" href={playback(point.seconds)}>Open playback at {timeLabel(point.seconds)}</a>
          <Link className="analytics-link" href={`/analytics/episodes/${video.videoId}#${evidenceId}`}>View source samples</Link><Link className="analytics-link" href={inspectHref(point.elapsedRatio)}>Inspect scene</Link>
        </div>
      </article>)}</div>
    </>}
  </Section>}</>;
}

export function EpisodePerformance({ video, latest, peers, scene, ratio, timestamp, route }: { video: Video; latest: string | null; peers?: Video[]; scene: SceneState; ratio?: string; timestamp?: string; route: string }) {
  const group = video.productionLink?.production.episode;
  return <>
    <Section title="Publication performance">
      {video.privacyStatus !== "public" ? <Empty title="Publication age unavailable" detail="Age comparisons use videos with a public YouTube publication date. Refresh Analytics to check the video status." /> : <>
        <p className="section-note">Published {clock.format(video.publishedAt)} Pacific. Complete days begin the next Pacific calendar day.</p>
        <StudioForm action={loadEpisodeMetrics.bind(null, video.videoId, Boolean(peers))} label={peers ? "Load story comparisons" : "Load publication metrics"} variant="secondary" />
        <div className="table-scroll" role="region" aria-label="Publication age" tabIndex={0}>
          <table><thead><tr><th scope="col">Window</th><th scope="col">Pacific source dates</th><th scope="col">YouTube metrics</th></tr></thead>
            <tbody>{publicationFor(video, latest).map(({ age, start, end, row, pending }) => <tr key={age}>
              <th scope="row">{ageLabels[age]}</th><td>{start === end ? start : start + " to " + end}</td>
              <td>{pending ? `Pending through ${end}` : row ? <Metrics metrics={row.metrics} /> : "Metrics not loaded"}</td>
            </tr>)}</tbody></table>
        </div>
      </>}
    </Section>
    {peers && group && <Section title={group.story + " · Episode comparison"}>
      {peers.length < 2 ? <Empty title="No other linked episodes of this format" detail="Assign another YouTube production to the same story and format in Publishing." /> :
        <div className="table-scroll" role="region" aria-label="Story episode comparison" tabIndex={0}>
          <table><thead><tr><th scope="col">Episode</th><th scope="col">First 7 complete days</th><th scope="col">First 28 complete days</th></tr></thead>
            <tbody>{peers.map((peer) => {
              const linked = peer.productionLink!.production;
              const windows = publicationFor(peer, latest);
              return <tr key={peer.videoId}><th scope="row"><Link href={`/productions/${linked.id}?tab=performance`}>
                {linked.episode!.sequence}. {linked.title}</Link></th>
                {windows.slice(1).map(({ age, row, pending, start, end }) => <td key={age}>
                  {peer.privacyStatus !== "public" ? "Publication age unavailable" : pending ? "Pending" : row ? <Metrics metrics={row.metrics} /> : "Metrics not loaded"}
                  {peer.privacyStatus === "public" && <small>{start} to {end} (Pacific)</small>}
                </td>)}
              </tr>;
            })}</tbody></table>
        </div>}
    </Section>}
    <Retention video={video} latest={latest} inspectHref={(ratio) => `${route}${route.includes("?") ? "&" : "?"}sceneRatio=${encodeURIComponent(ratio)}#scene-inspector`} /><SceneInspector state={scene} ratio={ratio} timestamp={timestamp} productionId={video.productionLink?.productionId ?? null} videoId={video.videoId} duration={video.durationSeconds} retention={video.analysis?.retention} route={route} />
  </>;
}
