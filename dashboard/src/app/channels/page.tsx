import Link from "next/link";
import { Plus } from "lucide-react";
import { ActionLink, Dot, Empty, Heading } from "@/components/ui";
import { Filters } from "@/components/filters";
import { db } from "@/server/db";
import { matches, param, type Params } from "@/server/queries";

export default async function Channels({ searchParams }: { searchParams: Promise<Params> }) {
  const query = param(await searchParams, "q");
  const channels = await db.channel.findMany({ orderBy: { name: "asc" }, include: { accounts: true, _count: { select: { productions: true } } } });
  const filtered = channels.filter((channel) => matches(query, channel.name, channel.niche, channel.language));
  return <>
    <Heading title="All Channels" description="Manage publishing destinations, creative profiles and engine compatibility."
      actions={<ActionLink href="/channels/new" icon={Plus} primary>Add channel</ActionLink>} />
    <Filters path="/channels" query={query} filters={[]} searchLabel="Search channels" />
    {filtered.length ? <ul className="data-list directory">{filtered.map((channel) => <li key={channel.id}>
      <Dot color={channel.color} /><div className="row-main"><Link href={`/channels/${channel.id}`}>{channel.name}</Link>
        <small>{channel.niche || channel.description || channel.language || "Channel profile"}</small></div>
      <small>{channel.accounts.map((account) => account.platform).join(" / ")}</small>
      <small>{channel._count.productions} {channel._count.productions === 1 ? "production" : "productions"}</small>
    </li>)}</ul> : <Empty title={query ? "No matching channels" : "No channels yet"} />}
  </>;
}
