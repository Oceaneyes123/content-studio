import { Field, StudioForm } from "@/components/form";
import { humanize } from "@/domain/format";
import { platforms, priorities, researchStatuses } from "@/domain/workflow";
import { saveIdea } from "@/server/actions";
import type { Idea } from "@/generated/prisma/client";
import { selections } from "@/server/queries";

export function IdeaForm({ idea, channels, formats }: {
  idea?: Idea; channels: { id: string; name: string }[]; formats: { id: string; name: string }[];
}) {
  return <StudioForm action={saveIdea.bind(null, idea?.id ?? null)} label={idea ? "Save idea" : "Capture idea"}>
    <div className="form-grid">
      <Field label="Title" name="title" value={idea?.title} required wide placeholder="What should we make?" />
      <Field label="Description" name="description" value={idea?.description} area wide />
      <Field label="Supporting notes" name="notes" value={idea?.notes} area wide />
      <Field label="Source URL" name="sourceUrl" type="url" value={idea?.sourceUrl} />
      <Field label="Content category" name="category" value={idea?.category} />
      <Field label="Suggested channel" name="channelId" value={idea?.channelId} options={[["", "Unassigned"], ...selections(channels)]} />
      <Field label="Suggested platform" name="platform" value={idea?.platform} options={[["", "Unassigned"], ...platforms.map((value) => [value, value] as const)]} />
      <Field label="Suggested format" name="formatId" value={idea?.formatId} options={[["", "Unassigned"], ...selections(formats)]} />
      <Field label="Priority" name="priority" value={idea?.priority ?? "NORMAL"} options={priorities.map((value) => [value, humanize(value)])} />
      <Field label="Research status" name="researchStatus" value={idea?.researchStatus ?? "UNREVIEWED"} options={researchStatuses.map((value) => [value, humanize(value)])} />
      <Field label="Tags" name="tags" value={idea?.tags} placeholder="Comma-separated" />
      <Field label="Potential audience" name="audience" value={idea?.audience} wide />
      <label className="wide check"><input name="allowDuplicate" type="checkbox" /> Allow duplicate title</label>
    </div>
  </StudioForm>;
}
