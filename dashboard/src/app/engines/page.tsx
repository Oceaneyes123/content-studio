import Link from "next/link";
import { Cpu, Plus } from "lucide-react";
import { ActionLink, Empty, Heading } from "@/components/ui";
import { Filters } from "@/components/filters";
import { db } from "@/server/db";
import { matches, param, type Params } from "@/server/queries";

export default async function Engines({ searchParams }: { searchParams: Promise<Params> }) {
  const query = param(await searchParams, "q");
  const engines = await db.animationEngine.findMany({ include: { _count: { select: { channels: true, productions: true } } }, orderBy: { name: "asc" } });
  const filtered = engines.filter((engine) => matches(query, engine.name, engine.repositoryPath, engine.description));
  return <>
    <Heading title="Animation Engines" description="Register independent animation repositories for manual handoff."
      actions={<ActionLink href="/engines/new" icon={Plus} primary>Register engine</ActionLink>} />
    <Filters path="/engines" query={query} filters={[]} searchLabel="Search engines" />
    {filtered.length ? <ul className="data-list directory">{filtered.map((engine) => <li key={engine.id}>
      <Cpu size={17} aria-hidden /><div className="row-main"><Link href={`/engines/${engine.id}`}>{engine.name}</Link>
        <small>{engine.repositoryPath}</small></div><small>{engine._count.channels} compatible channels</small>
    </li>)}</ul> : <Empty title={query ? "No matching engines" : "No engines registered"} detail={query ? undefined : "Add a path to a repository you already use."} />}
  </>;
}
