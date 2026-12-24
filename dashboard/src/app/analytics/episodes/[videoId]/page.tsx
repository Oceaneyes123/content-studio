import { notFound } from "next/navigation";
import { ActionLink, Heading } from "@/components/ui";
import { videoIdSchema, watchLink } from "@/server/analytics/episodes";
import { episodeAnalytics } from "@/server/analytics/runtime";
import { EpisodePerformance } from "../../episode-performance";

export default async function EpisodePage({ params }: { params: Promise<{ videoId: string }> }) {
  const id = videoIdSchema.safeParse((await params).videoId);
  if (!id.success) notFound();
  const detail = await episodeAnalytics.detail(id.data);
  if (!detail?.video) notFound();
  const { video, latest } = detail;
  const production = video.productionLink?.production;
  return <>
    <Heading title={video.title} description={"YouTube video ID " + video.videoId} parent={{ href: "/analytics?view=episodes", label: "Episodes" }}
      actions={<ActionLink href={watchLink(video.videoId)}>Watch on YouTube</ActionLink>} />
    {production ? <p className="section-note">Linked production{" "}
      <a className="analytics-link" href={`/productions/${production.id}?tab=performance`}>{production.title}</a></p> :
      <p className="section-note">No linked production. Link this video from the production’s Publishing tab.</p>}
    <EpisodePerformance video={video} latest={latest} />
  </>;
}
