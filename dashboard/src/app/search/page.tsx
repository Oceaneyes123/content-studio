import Link from "next/link";
import { Empty, Heading, Section } from "@/components/ui";
import { Filters } from "@/components/filters";
import { param, type Params } from "@/server/queries";
import { searchRecords } from "@/server/search";
import { searchSections } from "@/domain/search";

export default async function Search({ searchParams }: { searchParams: Promise<Params> }) {
  const query = param(await searchParams, "q")?.slice(0, 200).trim() ?? "";
  const results = await searchRecords(query, 25);
  return <>
    <Heading title="Search workspace" />
    <Filters path="/search" query={query} filters={[]} />
    {!results.length ? <Empty title={query ? "No matching records" : "Enter a search term"} /> :
      searchSections.map(([group, title]) => {
        const list = results.filter((result) => result.group === group);
        return list.length > 0 && <Section title={title} key={group}>
          <ul className="data-list">{list.map((result) => <li key={result.href}><Link href={result.href}>{result.label}</Link></li>)}</ul>
        </Section>;
      })}
  </>;
}
