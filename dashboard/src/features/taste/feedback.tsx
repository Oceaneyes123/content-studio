import { Field, StudioForm } from "@/components/form";
import { tasteCategories, tasteDecisions } from "@/domain/creative-taste";
import { archiveCreativeFeedback, importCreativeFeedback, saveCreativeFeedback } from "@/server/actions";
import type { CreativeFeedback } from "@/domain/creative-taste";

function FeedbackFields({ card }: { card?: CreativeFeedback }) {
  return <div className="form-grid">
    <Field name="title" label="Decision title" value={card?.title} required />
    <Field name="category" label="Category" options={tasteCategories.map((key) => [key, key])} value={card?.category} required />
    <Field name="decision" label="Decision" options={tasteDecisions.map((key) => [key, key === "APPROVED" ? "Approved" : "Rejected"])} value={card?.decision ?? "REJECTED"} required />
    <Field name="reason" label="Why" value={card?.reason} area wide required />
    <Field name="guidance" label="Guidance for future work" value={card?.guidance} area wide required />
    <Field name="beforeReference" label="Before reference" value={card?.beforeReference} hint="Optional: project-relative path or URL of the prior still or clip." />
    <Field name="regressionCheck" label="Creative regression check" options={[["", "None (review manually)"], ["CONTINUOUS_CAMERA", "Continuous camera motion"]]} value={card?.regressionCheck ?? ""} hint="Only enable for explicit Camera feedback requiring continuous motion. Evidence and shock holds remain review exceptions." />
    <Field name="afterReference" label="After reference" value={card?.afterReference} hint="Optional: path or URL of the reviewed result." />
  </div>;
}

export function CreativeFeedbackForm({ channelId }: { channelId: string }) {
  return <StudioForm action={saveCreativeFeedback.bind(null, channelId, null)} label="Record creative decision"><FeedbackFields /></StudioForm>;
}

export function CreativeFeedbackCard({ card }: { card: CreativeFeedback }) {
  return <article className="section" aria-label={card.title}>
    <div className="section-head"><h3>{card.title}</h3><span>{card.category} · {card.decision === "APPROVED" ? "Approved" : "Rejected"}</span></div>
    <p><strong>Why: </strong>{card.reason}</p><p><strong>Future guidance: </strong>{card.guidance}</p>
    {card.category === "Camera" && card.regressionCheck === "CONTINUOUS_CAMERA" && <p><strong>Regression check:</strong> Continuous camera motion</p>}
    {card.sourceTool && <div className="break-words"><p><strong>Captured from: </strong>{card.sourceTool} · {card.sourceSession} · {card.sourceEvent}</p><p><strong>Owner feedback: </strong>{card.ownerExcerpt}</p><p className="muted">Saved: {card.createdAt} · {card.id}</p></div>}
    {card.beforeReference && <p className="break-words"><strong>Before: </strong>{card.beforeReference}</p>}
    {card.afterReference && <p className="break-words"><strong>After: </strong>{card.afterReference}</p>}
    {!card.archivedAt && <details><summary>Edit decision</summary>
      <StudioForm action={saveCreativeFeedback.bind(null, card.channelId, card.id)} label="Save decision"><FeedbackFields card={card} /></StudioForm>
    </details>}
    <StudioForm action={archiveCreativeFeedback.bind(null, card.channelId, card.id, !card.archivedAt)} label={card.archivedAt ? "Restore decision" : "Archive decision"} variant="secondary" compact />
  </article>;
}

export function CreativeFeedbackImport({ channelId }: { channelId: string }) {
  return <StudioForm action={importCreativeFeedback.bind(null, channelId)} label="Import session feedback" confirm="Record this packet as explicit owner feedback for this channel?">
    <Field name="packet" label="Feedback packet (JSON)" area wide required hint="Use only a packet containing your actual decision and the relevant excerpt." />
  </StudioForm>;
}
