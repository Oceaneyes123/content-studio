import Link from "next/link";
import { Archive, Layers, Plus } from "lucide-react";
import { ActionLink, Dot, Empty, Heading, Priority, Tabs } from "@/components/ui";
import { Filters } from "@/components/filters";
import { db } from "@/server/db";
import { humanize, shortDate } from "@/domain/format";
import { listOptions, matches, param, selections, type Params } from "@/server/queries";
import { platforms, priorities, researchStatuses } from "@/domain/workflow";
import { IdeaBoard } from "@/features/ideas/board";

const views = [["table", "Table"], ["list", "List"], ["board", "Kanban"]] as const;

export default async function IdeaInbox({ searchParams }: { searchParams: Promise<Params> }) {
  const query = await searchParams;
  const scope = param(query, "scope");
  const archived = scope === "archived";
  const view = views.some(([id]) => id === query.view) ? String(query.view) : "table";
  const [ideas, [channels, formats]] = await Promise.all([
    db.idea.findMany({
      where: { archivedAt: archived ? { not: null } : null },
      orderBy: { createdAt: "desc" }, include: { production: true, channel: true, format: true },
    }),
    listOptions(),
  ]);
  const options = [
    ["channelId", "Any channel", [["unassigned", "Unassigned"], ...selections(channels)]],
    ["platform", "Any platform", platforms.map((v) => [v, v])],
    ["formatId", "Any format", selections(formats)],
    ["priority", "Any priority", priorities.map((v) => [v, humanize(v)])],
    ["researchStatus", "Any research status", researchStatuses.map((v) => [v, humanize(v)])],
  ] as const;
  const filtered = ideas.filter((idea) => matches(param(query, "q"), idea.title, idea.description, idea.tags, idea.category, idea.notes) &&
    options.every(([key]) => !query[key] || (idea[key] ?? "unassigned") === query[key]));
  const tabs = views.map(([id, label]) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) if (typeof value === "string" && value) params.set(key, value);
    params.set("view", id);
    return { id, label, href: `/ideas?${params}` };
  });
  type Idea = (typeof ideas)[number];
  function channel(idea: Idea) {
    return idea.channel ? <><Dot color={idea.channel.color} /> {idea.channel.name}</> : "Unassigned";
  }
  function ideaCard(idea: Idea) {
    return <article className="production-card" key={idea.id}>
      <div className="card-channel">{channel(idea)}</div><Link className="card-title" href={`/ideas/${idea.id}`}>{idea.title}</Link>
      {idea.description && <p className="card-meta">{idea.description}</p>}
      <footer><Priority value={idea.priority} /><time dateTime={idea.createdAt.toISOString()}>{shortDate(idea.createdAt)}</time></footer>
    </article>;
  }
  return <>
    <Heading title="Idea Inbox" description="Capture ideas as they come. Assign a channel when you’re ready."
      actions={<><ActionLink href={archived ? "/ideas" : "/ideas?scope=archived"} icon={Archive}>{archived ? "Active ideas" : "Archive"}</ActionLink>
        <ActionLink href="/ideas/bulk" icon={Layers}>Bulk capture</ActionLink><ActionLink href="/ideas/new" primary icon={Plus}>Capture idea</ActionLink></>} />
    {archived && <p className="notice">Viewing archived ideas.</p>}
    <Tabs items={tabs} current={view} />
    <Filters path="/ideas" query={param(query, "q")} searchLabel="Search ideas" preserved={{ view, scope }}
      filters={options.map(([name, label, values]) => ({ name, label, options: values.map(([value, text]) => [value, text]), value: param(query, name) }))} />
    {!filtered.length ? <Empty title={ideas.length ? "No matching ideas" : archived ? "No archived ideas" : "Your inbox is empty"} detail={ideas.length ? "Try a different search or filter." : archived ? undefined : "Capture a title to get started."} /> :
      view === "board" ? archived ? <div className="board-scroll" tabIndex={0} role="region" aria-label="Ideas grouped by research status"><div className="board idea-board">
        {researchStatuses.map((status) => <section className="lane" key={status}><h3>{humanize(status)} <span className="lane-count">{filtered.filter((idea) => idea.researchStatus === status).length}</span></h3>
          {filtered.filter((idea) => idea.researchStatus === status).map(ideaCard)}</section>)}
      </div></div> : <IdeaBoard ideas={filtered.map(({ id, title, description, researchStatus, priority, createdAt, channel }) => ({
        id, title, description, researchStatus, priority, createdAt, channel: channel && { name: channel.name, color: channel.color },
      }))} /> :
      view === "list" ? <div className="idea-list">{filtered.map(ideaCard)}</div> :
      <div className="table-scroll"><table><thead><tr><th>Idea</th><th>Channel</th><th>Priority</th><th>Research</th><th>Captured</th></tr></thead>
        <tbody>{filtered.map((idea) => <tr key={idea.id}><td><Link href={`/ideas/${idea.id}`}>{idea.title}</Link>
          {(idea.production || idea.category) && <small>{idea.production ? "In production" : idea.category}</small>}</td>
          <td>{channel(idea)}</td><td><Priority value={idea.priority} /></td><td>{humanize(idea.researchStatus)}</td>
          <td><time dateTime={idea.createdAt.toISOString()}>{shortDate(idea.createdAt)}</time></td></tr>)}</tbody>
      </table></div>}
  </>;
}
