export const searchSections = [
  ["ideas", "Ideas"], ["productions", "Productions"], ["channels", "Channels"], ["engines", "Animation Engines"],
] as const;
export type SearchMatch = { href: string; label: string; group: (typeof searchSections)[number][0] };
