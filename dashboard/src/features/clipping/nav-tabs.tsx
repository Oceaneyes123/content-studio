"use client";

import { usePathname } from "next/navigation";
import { Tabs } from "@/components/ui";

const items = [
  { id: "overview", label: "Overview", href: "/clipping" },
  { id: "campaigns", label: "Campaigns", href: "/clipping/campaigns" },
  { id: "sources", label: "Sources & Candidates", href: "/clipping/sources" },
  { id: "clips", label: "Review Queue", href: "/clipping/clips" },
  { id: "submissions", label: "Submissions & Earnings", href: "/clipping/submissions" },
  { id: "performance", label: "Performance", href: "/clipping/performance" },
  { id: "settings", label: "Settings", href: "/clipping/settings" },
];

export function ClippingTabs() {
  const pathname = usePathname();
  let current = "overview";
  if (pathname.startsWith("/clipping/campaigns")) current = "campaigns";
  else if (pathname.startsWith("/clipping/sources")) current = "sources";
  else if (pathname.startsWith("/clipping/clips")) current = "clips";
  else if (pathname.startsWith("/clipping/submissions")) current = "submissions";
  else if (pathname.startsWith("/clipping/performance")) current = "performance";
  else if (pathname.startsWith("/clipping/settings")) current = "settings";
  return <Tabs items={items} current={current} />;
}
