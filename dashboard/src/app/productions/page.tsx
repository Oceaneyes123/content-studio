import { Plus } from "lucide-react";
import { ActionLink, Heading } from "@/components/ui";
import { ProductionFilters, ProductionRows } from "@/features/productions/board";
import { db } from "@/server/db";
import { filterProductions, listOptions, param, productionCards, type Params } from "@/server/queries";

export default async function Productions({ searchParams }: { searchParams: Promise<Params> }) {
  const query = await searchParams;
  const [rows, [channels, formats], settings] = await Promise.all([productionCards(), listOptions(), db.settings.findUnique({ where: { id: "workspace" } })]);
  const attention = param(query, "attention") === "yes";
  const title = attention ? "Needs your attention" : param(query, "active") ? "Active productions" :
    param(query, "month") === "current" ? "Published this month" : "Productions";
  return <>
    <Heading title={title}
      description={attention ? "Review blockers, failed stages and work awaiting a decision." : "Find an episode and pick up where you left off."}
      actions={<>{title !== "Productions" && <ActionLink href="/productions">All productions</ActionLink>}<ActionLink href="/productions/new" icon={Plus} primary>Create production</ActionLink></>} />
    <ProductionFilters path="/productions" query={query} channels={channels} formats={formats} />
    <ProductionRows rows={filterProductions(rows, query, settings?.timeZone)} empty={rows.length ? "No matching productions" : "No productions yet"} />
  </>;
}
