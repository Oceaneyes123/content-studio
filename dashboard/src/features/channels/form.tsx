import { Checks, Field, StudioForm } from "@/components/form";
import { stageKeys, platforms } from "@/domain/workflow";
import { selections } from "@/server/queries";
import { saveChannel } from "@/server/actions";
import type { Prisma } from "@/generated/prisma/client";

export const channelInclude = {
  accounts: true, defaultFormats: true, engines: true,
  workflow: { include: { stages: { orderBy: { position: "asc" as const } } } },
  _count: { select: { productions: true } },
};
type Profile = Prisma.ChannelGetPayload<{ include: typeof channelInclude }>;

const identity = [
  ["description", "Description", true], ["mission", "Core mission", true], ["niche", "Content niche", false],
  ["audience", "Target audience", false], ["countries", "Target countries", false], ["language", "Language", false],
  ["tone", "Tone of voice", true], ["writingGuidelines", "Writing guidelines", true], ["pillars", "Content pillars", true],
  ["avoidTopics", "Topics to avoid", true], ["references", "Reference content", true], ["frequency", "Publishing frequency", false],
] as const;

export function ChannelForm({ channel, formats, engines }: {
  channel?: Profile; formats: { id: string; name: string }[]; engines: { id: string; name: string }[];
}) {
  return <StudioForm action={saveChannel.bind(null, channel?.id ?? null)} label={channel ? "Save channel" : "Add channel"}>
    <div className="form-grid">
      <Field name="name" label="Channel name" value={channel?.name} required />
      <Field name="color" label="Identification color" value={channel?.color ?? "#B9A6F2"} type="color" />
      <Field name="url" label="Channel URL" value={channel?.url} type="url" />
      <Field name="logoUrl" label="Logo URL" value={channel?.logoUrl} type="url" />
      <Checks legend="Platforms" name="platforms" options={platforms.map((p) => [p, p])} selected={channel?.accounts.map(({ platform }) => platform) ?? ["YouTube"]} />
      {identity.map(([name, label, area]) => <Field key={name} name={name} label={label} value={channel?.[name]} area={area} wide={area} />)}
      <Field name="durationSeconds" label="Target duration (seconds)" value={channel?.durationSeconds} type="number" />
      <Field name="targetWpm" label="Target words per minute" value={channel?.targetWpm} type="number" />
      <Checks legend="Default content formats" name="formatIds" options={selections(formats)} selected={channel?.defaultFormats.map(({ id }) => id) ?? []} />
      <Field name="writingSkills" label="Default writing skills" value={channel?.writingSkills} hint="Skill names or paths for manual use." />
      <Field name="reviewSkills" label="Default review skills" value={channel?.reviewSkills} />
      <Field name="voiceProfiles" label="Default voice profiles" value={channel?.voiceProfiles} />
      <Checks legend="Compatible animation engines" name="engineIds" options={selections(engines)} selected={channel?.engines.map(({ id }) => id) ?? []} />
      <Field name="defaultEngineId" label="Default animation engine" options={[["", "None"], ...selections(engines)]} value={channel?.defaultEngineId} />
      <Field name="workflow" label="Workflow stages" value={(channel?.workflow?.stages.map(({ key }) => key) ?? stageKeys).join("\n")} area wide required
        hint="For new productions. Reorder stage keys or remove optional stages, such as RESEARCH for fiction. Keep IDEA first, PUBLISHED last, and include BRIEF and READY_TO_PUBLISH." />
    </div>
  </StudioForm>;
}
