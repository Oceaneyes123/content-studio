import { db } from "./db";
import { matches } from "./queries";
import { searchSections, type SearchMatch } from "../domain/search";

export async function searchRecords(term: string, limit: number): Promise<SearchMatch[]> {
  const query = term.slice(0, 200).trim();
  if (!query) return [];
  const results = await Promise.all([
    db.idea.findMany({ select: { id: true, title: true, description: true, tags: true }, orderBy: { updatedAt: "desc" } })
      .then((rows) => rows.filter((row) => matches(query, row.title, row.description, row.tags)).map(({ id, title }) => ({ id, label: title }))),
    db.production.findMany({ select: { id: true, title: true, nextAction: true }, orderBy: { updatedAt: "desc" } })
      .then((rows) => rows.filter((row) => matches(query, row.title, row.nextAction)).map(({ id, title }) => ({ id, label: title }))),
    db.channel.findMany({ select: { id: true, name: true, niche: true }, orderBy: { name: "asc" } })
      .then((rows) => rows.filter((row) => matches(query, row.name, row.niche)).map(({ id, name }) => ({ id, label: name }))),
    db.animationEngine.findMany({ select: { id: true, name: true, description: true }, orderBy: { name: "asc" } })
      .then((rows) => rows.filter((row) => matches(query, row.name, row.description)).map(({ id, name }) => ({ id, label: name }))),
  ]);
  return results.flatMap((rows, index) => {
    const group = searchSections[index][0];
    return rows.slice(0, limit).map(({ id, label }) => ({ href: `/${group}/${id}`, label, group }));
  });
}
