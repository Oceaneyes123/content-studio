import Link from "next/link";
import { Field, StudioForm } from "@/components/form";
import { ActivityList, Empty, Section, type ActivityItem } from "@/components/ui";
import { humanize } from "@/domain/format";
import { currentStage, isDone, researchStatuses, stageLabel, states } from "@/domain/workflow";
import { removeSource, saveBrief, saveResearchNotes, saveSource, setStage } from "@/server/actions";
import type { Prisma, ResearchSource } from "@/generated/prisma/client";
import { selections } from "@/server/queries";

export const productionInclude = {
  channel: true, format: true, engine: true, brief: true, idea: true,
  stages: { orderBy: { position: "asc" as const } },
  sources: { orderBy: { createdAt: "desc" as const } },
};
export type Production = Prisma.ProductionGetPayload<{ include: typeof productionInclude }>;

export function ProductionOverview({ production, activity }: { production: Production; activity: ActivityItem[] }) {
  const current = currentStage(production.stages);
  const completed = production.stages.filter((stage) => isDone(stage.state)).length;
  const approvals = production.stages.filter((stage) => stage.state === "AWAITING_APPROVAL");
  const firstPending = production.stages.findIndex((stage) => !isDone(stage.state));
  return <>
    <div className="overview-grid production-summary">
      <Section title="Production brief" link={{ href: `?tab=brief`, label: "Open brief" }}>
        <dl className="details">
          <dt>Topic</dt><dd>{production.brief?.topic || "Add a topic to the brief."}</dd>
          <dt>Intended payoff</dt><dd>{production.brief?.payoff || "Unspecified"}</dd>
          <dt>Next action</dt><dd>{production.nextAction || (current && stageLabel(current.key)) || "Define the brief"}</dd>
          <dt>Blockers</dt><dd>{production.blockers || "None recorded"}</dd>
          {production.idea && <><dt>Source idea</dt><dd><Link href={`/ideas/${production.idea.id}`}>{production.idea.title}</Link></dd></>}
        </dl>
      </Section>
      <Section title="Progress">
        <div className="progress-summary"><strong>{completed} of {production.stages.length} stages finished</strong>
          <progress aria-label="Workflow progress" value={completed} max={production.stages.length || 1} /></div>
        <div className="progress-detail"><span>Pending approval</span><strong>{approvals.length ? approvals.map((stage) => stageLabel(stage.key)).join(", ") : "None"}</strong></div>
        <div className="progress-detail"><span>Artifacts</span><strong><Link href="?tab=export">Package export available in P2</Link></strong></div>
      </Section>
    </div>
    <Section title="Workflow stages">
      <p className="section-note">Each stage depends on the preceding applicable stage. Reopening a finished step marks dependent work outdated.</p>
      <ol className="data-list stage-list">
        {production.stages.map((stage, index) => {
          const locked = firstPending >= 0 && index > firstPending;
          return <li key={stage.id}>
            <span className={`step-number ${isDone(stage.state) ? "done" : ""}`}>{index + 1}</span>
            <div className="row-main"><strong>{stageLabel(stage.key)}</strong>
              <small>{locked && stage.state === "NOT_STARTED" ? `Waiting for ${stageLabel(production.stages[firstPending].key).toLowerCase()}` : states[stage.state]}</small></div>
            {!locked && <StudioForm key={stage.state} action={setStage.bind(null, production.id, stage.id)} compact label="Update" variant="secondary">
              <label className="sr-only" htmlFor={`state-${stage.id}`}>{stageLabel(stage.key)} status</label>
              <select id={`state-${stage.id}`} name="state" defaultValue={stage.state}>
                {Object.entries(states).filter(([key]) => stage.key !== "PUBLISHED" || key !== "SKIPPED")
                  .map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </StudioForm>}
          </li>;
        })}
      </ol>
    </Section>
    <Section title="Recent changes" link={{ href: "?tab=activity", label: "All activity" }}><ActivityList items={activity.slice(0, 5)} /></Section>
  </>;
}

const briefFields = [
  ["topic", "Topic"], ["angle", "Content angle"], ["audience", "Target audience"], ["payoff", "Intended payoff"],
  ["mainMessage", "Main message"], ["constraints", "Creative constraints"], ["references", "Reference materials"], ["skills", "Selected skills"],
] as const;

export function Brief({ production, formats }: { production: Production; formats: { id: string; name: string }[] }) {
  return <Section title="Production brief" className="form-section"><StudioForm action={saveBrief.bind(null, production.id)} label="Save brief">
    <div className="form-grid">
      {briefFields.map(([name, label]) => <Field key={name} name={name} label={label} value={production.brief?.[name]} area={name !== "topic"} wide />)}
      <Field name="durationSeconds" label="Duration target (seconds)" value={production.brief?.durationSeconds} type="number" />
      <Field name="formatId" label="Content format" options={selections(formats)} value={production.formatId} required />
    </div>
  </StudioForm></Section>;
}

function SourceForm({ productionId, source }: { productionId: string; source?: ResearchSource }) {
  return <StudioForm action={saveSource.bind(null, productionId, source?.id ?? null)} label={source ? "Save source" : "Add source"}>
    <div className="form-grid">
      <Field name="title" label="Source title" value={source?.title} required />
      <Field name="url" label="Source URL" value={source?.url} type="url" />
      <Field name="claim" label="Claim" value={source?.claim} />
      <Field name="status" label="Fact-checking status" options={researchStatuses.map((status) => [status, humanize(status)])} value={source?.status ?? "UNREVIEWED"} />
      <Field name="evidence" label="Evidence" value={source?.evidence} area wide />
    </div>
  </StudioForm>;
}

export function Research({ production }: { production: Production }) {
  return <>
    {!production.stages.some((stage) => stage.key === "RESEARCH") && <p className="notice">Research is optional in this production’s workflow.</p>}
    <Section title="Research notes" className="form-section"><StudioForm action={saveResearchNotes.bind(null, production.id)} label="Save research notes">
      <div className="form-grid"><Field name="researchNotes" label="Notes" value={production.brief?.researchNotes} wide area /></div>
    </StudioForm></Section>
    <Section title="Sources and claims" className="form-section">
      {!production.sources.length && <Empty title="No sources added" />}
      {production.sources.map((source) => <details className="source-entry" key={source.id}>
        <summary>{source.title} <small>{humanize(source.status)}</small></summary>
        {source.url && <p><a href={source.url} target="_blank" rel="noreferrer" className="text-link">Open source ↗</a></p>}
        <SourceForm productionId={production.id} source={source} />
        <StudioForm action={removeSource.bind(null, production.id, source.id)} label="Remove source" variant="danger" confirm="Remove this research source?" />
      </details>)}
      <details className="source-entry"><summary>Add a research source</summary><SourceForm productionId={production.id} /></details>
    </Section>
  </>;
}
