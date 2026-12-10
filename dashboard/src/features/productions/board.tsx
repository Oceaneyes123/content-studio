import Link from "next/link";
import { AlertTriangle, SlidersHorizontal } from "lucide-react";
import { Filters } from "@/components/filters";
import { Dot, Empty, Priority } from "@/components/ui";
import { shortDate, humanize } from "@/domain/format";
import { groups, currentStage, pipelineGroup, priorities, platforms, states, stageLabel } from "@/domain/workflow";
import { param, selections, type Params, type ProductionCard } from "@/server/queries";

export function ProductionFilters({ path, query, channels, formats, search = true, collapsible = false }: {
  path: string; query: Params; channels: { id: string; name: string }[]; formats: { id: string; name: string }[]; search?: boolean; collapsible?: boolean;
}) {
  const options = [
    ["channel", "All channels", selections(channels)], ["platform", "All platforms", platforms.map((p) => [p, p] as const)],
    ["format", "All formats", selections(formats)], ["priority", "Any priority", priorities.map((p) => [p, humanize(p)] as const)],
    ["state", "Any status", Object.entries(states)], ["stage", "All stages", groups.map((group) => [group, group] as const)],
  ] as const;
  const filters = options.map(([name, label, options]) => ({ name, label, options, value: param(query, name) }));
  const count = filters.filter(({ value }) => value).length;
  const form = <Filters path={path} query={search ? param(query, "q") : undefined} searchLabel="Search productions"
    preserved={{ attention: param(query, "attention"), active: param(query, "active"), month: param(query, "month") }}
    filters={filters} />;
  if (!collapsible) return form;
  return <details className="pipeline-filters" open={count > 0}>
    <summary className="overview-disclosure"><SlidersHorizontal size={14} aria-hidden /> Filters {count > 0 && <small>({count} active)</small>}</summary>
    {form}
  </details>;
}

export function ProductionRows({ rows, empty = "No productions found" }: { rows: ProductionCard[]; empty?: string }) {
  if (!rows.length) return <Empty title={empty} />;
  return <ul className="data-list">{rows.map((row) => {
    const stage = currentStage(row.stages);
    return <li key={row.id} className="production-row">
      <Dot color={row.channel.color} />
      <div className="row-main"><Link href={`/productions/${row.id}`}>{row.title}</Link><small>{row.channel.name} / {row.platform} / {row.format.name}</small></div>
      <div className="row-status"><span>{stage ? stageLabel(stage.key) : "Idea"}</span>
        <small className={row.blockers ? "warning-text" : undefined}>{row.blockers || (stage && states[stage.state])}</small></div>
      <Priority value={row.priority} /><time dateTime={row.updatedAt.toISOString()}>{shortDate(row.updatedAt)}</time>
    </li>;
  })}</ul>;
}

export function Board({ rows }: { rows: ProductionCard[] }) {
  return <div className="board-scroll" tabIndex={0} role="region" aria-label="Production pipeline columns">
    <div className="board">{groups.map((group) => {
      const column = rows.filter((row) => pipelineGroup(row.stages) === group);
      return <section className="lane" key={group}>
        <h3>{group}<span className="lane-count">{column.length}</span></h3>
        {column.map((row) => {
          const stage = currentStage(row.stages);
          return <article className="production-card" key={row.id}>
            <div className="card-channel"><Dot color={row.channel.color} /> {row.channel.name}</div>
            <Link className="card-title" href={`/productions/${row.id}`}>{row.title}</Link>
            <div className="card-meta">{row.platform} / {row.format.name}</div>
            {stage && row.nextAction && <div className="card-meta">{stageLabel(stage.key)} / {states[stage.state]}</div>}
            <p className="card-next">{row.nextAction || (stage ? stageLabel(stage.key) : "Define the brief")}</p>
            {row.blockers && <p className="card-blocker"><AlertTriangle size={13} aria-hidden />{row.blockers}</p>}
            <footer><Priority value={row.priority} /><time dateTime={row.updatedAt.toISOString()}>{shortDate(row.updatedAt)}</time></footer>
          </article>;
        })}
      </section>;
    })}</div>
  </div>;
}
