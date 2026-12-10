import Link from "next/link";
import { ChevronDown, Plus } from "lucide-react";
import { ActionLink, ActivityList, Dot, Empty, Heading, Section } from "@/components/ui";
import { Board, ProductionFilters, ProductionRows } from "@/features/productions/board";
import { currentStage, pipelineGroup, states } from "@/domain/workflow";
import { shortDate, workspaceDay } from "@/domain/format";
import { db } from "@/server/db";
import { filterProductions, listOptions, needsAttention, productionCards, type Params } from "@/server/queries";

export default async function Overview({ searchParams }: { searchParams: Promise<Params> }) {
  const query = await searchParams;
  const [rows, [channels, formats], backlog, activity, channelColors, settings] = await Promise.all([
    productionCards(), listOptions(), db.idea.count({ where: { archivedAt: null, production: null } }),
    db.activityLog.findMany({ orderBy: { createdAt: "desc" }, take: 5 }),
    db.channel.findMany({ select: { id: true, name: true, color: true }, orderBy: { name: "asc" } }),
    db.settings.findUnique({ where: { id: "workspace" } }),
  ]);
  const active = rows.filter((row) => !row.publishedAt);
  const attention = active.filter(needsAttention);
  const waiting = active.filter((row) => currentStage(row.stages)?.state === "AWAITING_APPROVAL");
  const running = active.filter((row) => ["RUNNING", "FAILED"].includes(currentStage(row.stages)?.state ?? ""));
  const now = new Date();
  const timeZone = settings?.timeZone ?? "Asia/Manila";
  const today = workspaceDay(now, timeZone);
  const upcoming = active.filter((row) => row.publishAt && row.publishAt.toISOString().slice(0, 10) >= today)
    .sort((a, b) => Number(a.publishAt) - Number(b.publishAt)).slice(0, 5);
  const metrics = [
    ["Idea backlog", backlog, "/ideas"],
    ["Active productions", active.length, "/productions?active=yes"],
    ["Awaiting approval", waiting.length, "/productions?state=AWAITING_APPROVAL"],
    ["Ready to publish", active.filter((row) => pipelineGroup(row.stages) === "Ready").length, "/productions?stage=Ready"],
    ["Published this month", filterProductions(rows, { month: "current" }, timeZone).length, "/productions?month=current"],
  ] as const;
  const pipeline = filterProductions(rows, query, timeZone);
  return <div className="studio-overview">
    <Heading title="Overview"
      actions={<><Link className="overview-action" href="/productions/new">Create production</Link><ActionLink href="/ideas/new" primary icon={Plus}>Capture idea</ActionLink></>} />
    <Section title="Pipeline" link={{ href: "/productions", label: "All productions" }} className="pipeline-section">
      {!!rows.length && <ProductionFilters path="/" query={query} channels={channels} formats={formats} search={false} collapsible />}
      {pipeline.length ? <Board rows={pipeline} /> :
        <div className="pipeline-empty">
          <strong>{rows.length ? "No matches" : "No productions yet"}</strong>
        </div>}
      {backlog > 0 && <Link className="overview-action" href="/ideas">{backlog} {backlog === 1 ? "idea" : "ideas"} in inbox</Link>}
    </Section>
    <div className="overview-grid">
      <Section title="Needs attention" link={{ href: "/productions?attention=yes", label: "Review work" }}>
        {attention.length ? <ProductionRows rows={attention.slice(0, 5)} /> : <p className="overview-note">All clear.</p>}
      </Section>
      <Section title="Publishing schedule">
        {upcoming.length ? <ul className="data-list">{upcoming.map((row) =>
          <li key={row.id}><Link href={`/productions/${row.id}?tab=publishing`}>{row.title}</Link><time dateTime={row.publishAt!.toISOString()}>{shortDate(row.publishAt!)}</time></li>
        )}</ul> : <p className="overview-note">Nothing scheduled.</p>}
      </Section>
    </div>
    <details className="workspace-details">
      <summary className="overview-disclosure"><ChevronDown size={15} aria-hidden /> Details</summary>
      <ul className="data-list overview-totals" aria-label="Production summary">
        {metrics.map(([label, count, href]) => <li key={label}><Link href={href}>{label}</Link><span>{count}</span></li>)}
      </ul>
      <div className="overview-grid">
        <Section title="Recently updated" link={{ href: "/productions", label: "All productions" }}>
          <ProductionRows rows={rows.slice(0, 4)} empty="No productions yet" />
        </Section>
        <Section title="Running or failed" link={{ href: "/resources/jobs", label: "Job Queue · P4" }}>
          {running.length ? <ul className="data-list">{running.slice(0, 5).map((row) => {
            const state = currentStage(row.stages)?.state;
            return <li key={row.id}><Link href={`/productions/${row.id}`}>{row.title}</Link><small>{state && states[state]}</small></li>;
          })}</ul> : <p className="overview-note">No stages to show.</p>}
        </Section>
        <Section title="Channels" link={{ href: "/channels", label: "All channels" }}>
          {channelColors.length ? <ul className="data-list">{channelColors.map((channel) => {
            const productions = rows.filter((row) => row.channelId === channel.id);
            return <li key={channel.id}><Dot color={channel.color} /><Link href={`/channels/${channel.id}`}>{channel.name}</Link>
              <small>{productions.filter((row) => !row.publishedAt).length} active / {productions.filter((row) => row.publishedAt).length} published</small></li>;
          })}</ul> : <Empty title="No channels yet" action={<ActionLink href="/channels/new">Add channel</ActionLink>} />}
        </Section>
        <Section title="Recent activity" link={{ href: "/activity", label: "Activity log" }}><ActivityList items={activity} /></Section>
      </div>
      <div className="overview-resource-links">
        <Link className="overview-action" href="/resources/calendar">Calendar <small>P5</small></Link>
        <Link className="overview-action" href="/resources/skills">Generate script <small>P1</small></Link>
      </div>
    </details>
  </div>;
}
