import Link from "next/link";
import { ArrowUpRight, CircleDashed, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { humanize, shortDate } from "@/domain/format";
import { Button } from "@/components/ui/button";

export function Heading({ title, description, actions, parent, eyebrow }: {
  title: string; description?: string; actions?: ReactNode; parent?: { href: string; label: string }; eyebrow?: ReactNode;
}) {
  return <header className="page-heading">
    <div>{parent && <Link className="parent-link" href={parent.href}>{parent.label}</Link>}
      {eyebrow}
      <h1>{title}</h1>{description && <p>{description}</p>}
    </div>
    {actions && <div className="actions">{actions}</div>}
  </header>;
}

export function ActionLink({ href, children, primary, icon: Icon }: { href: string; children: ReactNode; primary?: boolean; icon?: LucideIcon }) {
  return <Button asChild variant={primary ? "primary" : "secondary"}><Link href={href}>{Icon && <Icon size={15} aria-hidden />}{children}</Link></Button>;
}

export function Section({ title, link, children, className = "" }: { title: string; link?: { href: string; label: string }; children: ReactNode; className?: string }) {
  return <section className={`section ${className}`}>
    <div className="section-head"><h2>{title}</h2>{link && <Link href={link.href}>{link.label} <ArrowUpRight size={13} aria-hidden /></Link>}</div>
    {children}
  </section>;
}

export function Empty({ title, detail, action }: { title: string; detail?: string; action?: ReactNode }) {
  return <div className="empty">
    <CircleDashed size={19} aria-hidden /><div><strong>{title}</strong>{detail && <p>{detail}</p>}</div>{action}
  </div>;
}

export function Dot({ color }: { color: string }) {
  return <span className="channel-dot" style={{ backgroundColor: /^#[a-f\d]{6}$/i.test(color) ? color : "#999" }} aria-hidden />;
}

export function Priority({ value }: { value: string }) {
  return <span className={`priority priority-${value.toLowerCase()}`}>{humanize(value)}</span>;
}

export function Tabs({ items, current }: { items: { id: string; label: string; href: string; later?: string }[]; current: string }) {
  return <nav className="tabs" aria-label="Section">
    {items.map((item) => <Link href={item.href} key={item.id} aria-current={item.id === current ? "page" : undefined}>{item.label}{item.later && <span className="phase">{item.later}</span>}</Link>)}
  </nav>;
}

export type ActivityItem = { id: string; entity: string; entityId: string; message: string; createdAt: Date };
const entityRoutes: Record<string, string> = {
  idea: "ideas",
  channel: "channels",
  engine: "engines",
  production: "productions",
  clippingCampaign: "clipping/campaigns",
  clippingSource: "clipping/sources",
  clipProject: "clipping/clips",
};

export function ActivityList({ items }: { items: ActivityItem[] }) {
  if (!items.length) return <Empty title="No activity recorded" detail="Workspace changes appear here." />;
  return <ul className="data-list activity-list">
    {items.map((item) => {
      const route = item.message.startsWith("Removed ") ? undefined : entityRoutes[item.entity];
      return <li key={item.id}>
        <span className="event-dot" aria-hidden />
        {route ? <Link href={`/${route}/${item.entityId}`}>{item.message}</Link> : <span>{item.message}</span>}
        <time dateTime={item.createdAt.toISOString()}>{shortDate(item.createdAt)}</time>
      </li>;
    })}
  </ul>;
}
