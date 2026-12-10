import { ActivityList, Heading } from "@/components/ui";
import { Filters } from "@/components/filters";
import { db } from "@/server/db";
import { matches, param, type Params } from "@/server/queries";

const entities = [["idea", "Idea"], ["production", "Production"], ["channel", "Channel"], ["engine", "Engine"], ["settings", "Settings"]] as const;

export default async function Activity({ searchParams }: { searchParams: Promise<Params> }) {
  const query = await searchParams;
  const entity = param(query, "entity");
  const text = param(query, "q");
  const items = await db.activityLog.findMany({
    where: { ...(entity ? { entity } : {}), ...(text.trim() ? { message: { contains: text.trim() } } : {}) },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return <>
    <Heading title="Activity Logs" description="Latest 100 matching changes across your workspace." />
    <Filters path="/activity" query={text} filters={[{ name: "entity", label: "All record types", options: entities, value: entity }]} searchLabel="Search activity" />
    <ActivityList items={items.filter((item) => matches(text, item.message))} />
  </>;
}
