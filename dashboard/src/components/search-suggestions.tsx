"use client";

import { useDeferredValue } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { searchSections, type SearchMatch } from "@/domain/search";

export function SearchSuggestions({ query, onSelect }: { query: string; onSelect: () => void }) {
  const term = useDeferredValue(query.trim());
  const result = useQuery({
    queryKey: ["workspace-search", term],
    enabled: term.length >= 2,
    retry: false,
    queryFn: async ({ signal }) => {
      const response = await fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal });
      if (!response.ok) throw new Error("Could not search workspace records.");
      return await response.json() as SearchMatch[];
    },
  });
  if (term.length < 2) return null;
  if (result.isLoading) return <p role="status">Searching workspace…</p>;
  if (result.isError) return <p role="status">Could not load suggested records. Press Enter to try the full search.</p>;
  if (!result.data?.length) return <p className="muted">No matching records.</p>;
  return <ul className="palette-records">{result.data.map(({ href, label, group }) => <li key={href}>
    <Link href={href} onClick={onSelect}>{label}<small>{searchSections.find(([key]) => key === group)?.[1]}</small></Link>
  </li>)}</ul>;
}
