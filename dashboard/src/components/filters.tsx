import Link from "next/link";
import { Search, SlidersHorizontal } from "lucide-react";

export type Filter = { name: string; label: string; options: readonly (readonly [string, string])[]; value: string };

export function Filters({ path, query, filters, preserved, searchLabel = "Search records" }: {
  path: string; query?: string; filters: Filter[]; preserved?: Record<string, string>; searchLabel?: string;
}) {
  return <form action={path} className="filters">
    {preserved && Object.entries(preserved).filter(([, value]) => value).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
    {query !== undefined && <label className="filter-search">
      <Search size={15} aria-hidden /><input type="search" name="q" aria-label={searchLabel} placeholder={searchLabel} defaultValue={query} />
    </label>}
    {filters.map(({ name, label, options, value }) => <select name={name} key={name} aria-label={label} defaultValue={value}>
      <option value="">{label}</option>{options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
    </select>)}
    <button className="button" type="submit"><SlidersHorizontal size={14} aria-hidden /> Filter</button>
    {(query || filters.some(({ value }) => value)) && <Link className="text-link" href={preserved ? `${path}?${new URLSearchParams(preserved)}` : path}>Clear filters</Link>}
  </form>;
}
