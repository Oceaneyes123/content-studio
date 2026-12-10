import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { ActionLink, Heading, Section } from "@/components/ui";
import { StudioForm, Field } from "@/components/form";
import { IdeaForm } from "@/features/ideas/forms";
import { db } from "@/server/db";
import { listOptions } from "@/server/queries";
import { archiveIdea, bulkIdeas } from "@/server/actions";
import { shortDate } from "@/domain/format";

const parent = { href: "/ideas", label: "Idea Inbox" };

export default async function IdeaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (id === "bulk") return <>
    <Heading title="Bulk capture" parent={parent} description="Enter one idea title per line. Duplicate titles are skipped." />
    <Section title="Idea titles" className="form-section">
      <StudioForm action={bulkIdeas} label="Capture ideas"><div className="form-grid">
        <Field name="titles" label="Titles" area required wide hint="Up to 100 titles per entry." />
      </div></StudioForm>
    </Section>
  </>;

  const [idea, [channels, formats]] = await Promise.all([
    id === "new" ? null : db.idea.findUnique({ where: { id }, include: { production: true } }),
    listOptions(),
  ]);
  if (id !== "new" && !idea) notFound();
  return <>
    <Heading title={idea?.title ?? "Capture idea"} parent={parent} description={idea && `Captured ${shortDate(idea.createdAt)}${idea.archivedAt ? " / Archived" : ""}` || "A title is enough to start."}
      actions={idea && (idea.production
        ? <ActionLink href={`/productions/${idea.production.id}`} icon={ArrowUpRight}>Open production</ActionLink>
        : !idea.archivedAt && <ActionLink primary href={`/productions/new?idea=${idea.id}`} icon={ArrowUpRight}>Convert to production</ActionLink>)} />
    <Section title="Idea details" className="form-section"><IdeaForm idea={idea ?? undefined} channels={channels} formats={formats} /></Section>
    {idea && <Section title={idea.archivedAt ? "Restore idea" : "Archive idea"} className="form-section">
      <StudioForm action={archiveIdea.bind(null, idea.id, !idea.archivedAt)} label={idea.archivedAt ? "Restore idea" : "Archive idea"} variant="secondary" />
    </Section>}
  </>;
}
