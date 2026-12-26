import { notFound } from "next/navigation";
import { ActionLink, ActivityList, Dot, Empty, Heading, Priority, Section, Tabs } from "@/components/ui";
import { Field, StudioForm } from "@/components/form";
import { ProductionForm } from "@/features/productions/form";
import { Brief, ProductionOverview, Research, productionInclude } from "@/features/productions/workspace";
import { currentStage, stageLabel, states } from "@/domain/workflow";
import { dayValue, shortDate } from "@/domain/format";
import { removeRecord, saveProduction, savePublishDate } from "@/server/actions";
import { db } from "@/server/db";
import { param, productionFormOptions, type Params } from "@/server/queries";
import { EpisodePerformance, EpisodePublishing } from "@/app/analytics/episode-performance";
import { eligibleProduction } from "@/server/analytics/episodes";
import { readSceneState } from "@/app/analytics/scene-inspector";
import { episodeAnalytics } from "@/server/analytics/runtime";

const parent = { href: "/productions", label: "Productions" };
const tabs = [
  ["overview", "Overview", ""], ["brief", "Brief", ""], ["research", "Research", ""], ["script", "Script", "P1"],
  ["audio", "Audio & Timing", "P2"], ["storyboard", "Storyboard", "P3"], ["animation", "Animation", "P3"],
  ["review", "Review", "P1"], ["export", "Export", "P2"], ["publishing", "Publishing", ""], ["activity", "Activity", ""],
] as const;

const future: Record<string, string> = {
  script: "Write, review and version scripts with channel-specific skills.",
  audio: "Generate or import narration and align the final WAV.",
  storyboard: "Review scene manifests and storyboard revisions from your engine.",
  animation: "Track engine handoffs, preview renders and final videos.",
  review: "Review and approve specific artifact versions.",
  export: "Validate and export versioned production packages.",
};

export default async function ProductionPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Params> }) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (id === "new") {
    const ideaId = param(query, "idea");
    const [[channels, formats], idea] = await Promise.all([
      productionFormOptions(),
      ideaId ? db.idea.findUnique({ where: { id: ideaId }, include: { production: true } }) : null,
    ]);
    if (ideaId && !idea) notFound();
    if (idea?.production) return <><Heading title={idea.title} parent={parent} /><Empty title="This idea is already in production" action={<ActionLink href={`/productions/${idea.production.id}`}>Open production</ActionLink>} /></>;
    return <>
      <Heading title={idea ? "Convert idea to production" : "Create production"} description={idea ? idea.title : "Choose a channel, publishing platform and format."} parent={parent} />
      {idea?.archivedAt ? <Empty title="Restore this idea before converting it." action={<ActionLink href={`/ideas/${idea.id}`}>Open idea</ActionLink>} /> : channels.length ?
        <Section title="Production details" className="form-section">
          <ProductionForm action={saveProduction.bind(null, null, idea?.id ?? null)} channels={channels} formats={formats} defaults={idea ?? undefined} />
        </Section> : <Empty title="Add a channel first" action={<ActionLink href="/channels/new" primary>Add channel</ActionLink>} />}
    </>;
  }

  const tabParam = param(query, "tab");
  const editing = tabParam === "edit";
  const path = `/productions/${id}`;
  const production = await db.production.findUnique({ where: { id }, include: { ...productionInclude, youtubeLink: true } });
  if (!production) notFound();
  const hasPerformance = eligibleProduction(production) && Boolean(production.youtubeLink);
  const availableTabs = hasPerformance ? [...tabs, ["performance", "Performance", ""] as const] : tabs;
  const tab = availableTabs.find(([key]) => key === tabParam) ?? tabs[0];
  const episode = eligibleProduction(production) && (tab[0] === "publishing" || tab[0] === "performance")
    ? await episodeAnalytics.production(id) : null;
  const scene = tab[0] === "performance" && episode?.video ? await readSceneState(id) : { review: null, error: false };
  const current = currentStage(production.stages);
  const [[channels, formats], activity] = await Promise.all([
    editing || tab[0] === "brief" ? productionFormOptions() : [[], []],
    !editing && ["overview", "activity"].includes(tab[0])
      ? db.activityLog.findMany({ where: { entity: "production", entityId: id }, orderBy: { createdAt: "desc" }, take: 100 })
      : Promise.resolve([]),
  ]);
  return <>
    <Heading title={production.title} parent={parent} actions={<ActionLink href={editing ? path : `${path}?tab=edit`}>{editing ? "Back to overview" : "Edit production"}</ActionLink>} />
    <div className="production-meta">
      <span><Dot color={production.channel.color} /> {production.channel.name}</span>
      <span>{production.platform}</span><span>{production.format.name}</span><Priority value={production.priority} />
      <span>{current && `${stageLabel(current.key)} / ${states[current.state]}`}</span>
      <span>Engine: {production.engine?.name ?? "Unassigned"}</span>
    </div>
    <p className="production-next">Next action <strong>{production.nextAction || (production.publishedAt ? "Publication recorded" : current && stageLabel(current.key))}</strong></p>
    <Tabs items={availableTabs.map(([key, label, later]) => ({ id: key, label, href: key === "overview" ? path : `${path}?tab=${key}`, later }))} current={editing ? "" : tab[0]} />
    {editing ? <>
      <Section title="Production details" className="form-section">
        <ProductionForm action={saveProduction.bind(null, id, null)} channels={channels} formats={formats} defaults={production} editing />
      </Section>
      <Section title="Remove production" className="form-section">
        <p className="section-note">This removes the brief, research and workflow state. Any linked idea returns to the backlog.</p>
        <StudioForm action={removeRecord.bind(null, "production", id)} label="Remove production" variant="danger" confirm="Remove this production and its records? This cannot be undone." />
      </Section>
    </> : tab[2] ? <Empty title={`${tab[1]} is available in ${tab[2]}`} detail={future[tab[0]]} /> : <>
      {tab[0] === "overview" && <ProductionOverview production={production} activity={activity} />}
      {tab[0] === "brief" && <Brief production={production} formats={formats} />}
      {tab[0] === "research" && <Research production={production} />}
      {tab[0] === "activity" && <Section title="Production activity"><ActivityList items={activity} /></Section>}
      {tab[0] === "publishing" && <Section title="Target publication" className="form-section">
        <p className="section-note">{production.publishedAt ? `Published on ${shortDate(production.publishedAt)}.` : "Set a target day to show this production in Upcoming publishing. Mark the Published stage complete after you publish."}</p>
        <StudioForm action={savePublishDate.bind(null, id)} label="Save target date">
          <div className="form-grid"><Field label="Target publication date" name="publishAt" type="date" value={dayValue(production.publishAt)} /></div>
        </StudioForm>
      </Section>}
      {tab[0] === "publishing" && episode && <EpisodePublishing productionId={id} data={episode} />}
      {tab[0] === "performance" && (episode?.video
        ? <EpisodePerformance video={episode.video} latest={episode.latest} peers={episode.peers} scene={scene} ratio={param(query, "sceneRatio") || undefined} timestamp={param(query, "sceneTime") || undefined} route={`/productions/${id}?tab=performance`} />
        : <Empty title="No linked video" detail="Link an upload in Publishing to see performance." />)}
    </>}
  </>;
}
