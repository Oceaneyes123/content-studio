import { notFound } from "next/navigation";
import { Heading, Section, Empty } from "@/components/ui";
import { creativeBrief, tasteCategories } from "@/domain/creative-taste";
import { CreativeFeedbackCard, CreativeFeedbackForm, CreativeFeedbackImport } from "@/features/taste/feedback";
import { CreativeRegressionPanel } from "@/features/taste/regression-panel";
import { db } from "@/server/db";
import { feedbackDocumentPath, readCreativeFeedback } from "@/server/creative-feedback";

export const dynamic = "force-dynamic";

export default async function CreativeTastePage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ category?: string }>;
}) {
  const { id } = await params;
  const requested = (await searchParams).category;
  const category = tasteCategories.find((value) => value === requested);
  const channel = await db.channel.findUnique({ where: { id }, select: { name: true } });
  if (!channel) notFound();
  let cards;
  try { cards = await readCreativeFeedback(id); }
  catch { return <><Heading title="Creative taste" parent={{ href: `/channels/${id}`, label: channel.name }} /><p role="alert">Feedback document cannot be read. Check its path and format before making changes.</p></>; }
  const visible = cards.filter((card) => !card.archivedAt && (!category || category === card.category));
  const archived = cards.filter((card) => card.archivedAt);
  return <>
    <Heading title="Creative taste" parent={{ href: `/channels/${id}`, label: channel.name }} description="Remember what works, what was rejected and why, separately for each channel." />
    <Section title="Record a creative decision" className="form-section">
      <p className="muted">Record only human-reviewed choices. Link existing visual references; no media is uploaded here.</p>
      <CreativeFeedbackForm channelId={id} />
    </Section>
    <Section title="Session feedback" className="form-section">
      <p className="muted">Connected local assistants can record explicit decisions directly to the Markdown document using the taste command. If an external assistant has no access to the feedback document, import its JSON packet here. Refresh to see new captures and their receipts; no conversations are monitored automatically.</p>
      <p className="muted break-words"><strong>Source document:</strong> {feedbackDocumentPath(id)}</p>
      <CreativeFeedbackImport channelId={id} />
    </Section>
    <Section title="Reusable creative brief" className="form-section">
      <form method="get">
        <label htmlFor="taste-category">Filter by category </label>
        <select id="taste-category" name="category" defaultValue={category ?? ""}>
          <option value="">All categories</option>
          {tasteCategories.map((value) => <option key={value}>{value}</option>)}
        </select> <button type="submit">Apply filter</button>
      </form>
      <p className="muted">Copy this into any creative tool, AI assistant, or human handoff. Archived entries and other channels are excluded.</p>
      <textarea aria-label="Creative direction brief" className="w-full font-mono text-sm" readOnly rows={12} value={creativeBrief(channel.name, cards, category)} />
    </Section>
    <Section title="Creative regression checks" className="form-section">
      <p className="muted">Turn an explicit Camera decision into a measurable check when you record or edit it. Import an evaluated camera trace to flag unintended static holds; designed evidence/shock holds need human review. This checks sampled pose data, not a rendered video.</p>
      <CreativeRegressionPanel key={cards.filter(card => !card.archivedAt && card.category === "Camera" && card.regressionCheck === "CONTINUOUS_CAMERA").map(card => card.id + card.updatedAt).join(",")} channelId={id} activeRules={cards.filter(card => !card.archivedAt && card.category === "Camera" && card.regressionCheck === "CONTINUOUS_CAMERA").length} />
    </Section>
    <Section title="Active decisions">
      {visible.length ? visible.map((card) => <CreativeFeedbackCard key={card.id + card.updatedAt} card={card} />) : <Empty title="No matching creative decisions yet" />}
    </Section>
    {!!archived.length && <Section title="Archived decisions">{archived.map((card) => <CreativeFeedbackCard key={card.id} card={card} />)}</Section>}
  </>;
}
