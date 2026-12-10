import type { Metadata } from "next";
import { db } from "@/server/db";
import { Shell } from "@/components/shell";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Content Studio", template: "%s | Content Studio" },
  description: "Local production workspace for your channels and animation engines.",
};
export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const channels = await db.channel.findMany({ select: { id: true, name: true, color: true }, orderBy: { name: "asc" } });
  return <html lang="en" suppressHydrationWarning><head>
    <script dangerouslySetInnerHTML={{ __html: 'try { if (localStorage.getItem("studio-theme") === "light") document.documentElement.dataset.theme = "light" } catch {}' }} />
  </head><body><Shell channels={channels}>{children}</Shell></body></html>;
}
