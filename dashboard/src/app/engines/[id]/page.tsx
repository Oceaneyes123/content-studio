import { notFound } from "next/navigation";
import Link from "next/link";
import { Dot, Heading, Section } from "@/components/ui";
import { Field, StudioForm } from "@/components/form";
import { removeRecord, saveEngine } from "@/server/actions";
import { db } from "@/server/db";

const fields = [
  ["description", "Description", true], ["platforms", "Supported platforms", false],
  ["aspectRatios", "Supported aspect ratios", false], ["resolutions", "Supported resolutions", false],
  ["styles", "Supported animation styles", false], ["schemaVersions", "Supported package versions", false],
  ["storyboardSkill", "Storyboarding skill path", false], ["agentConfig", "Agent configuration notes", true],
  ["workingDirectory", "Working directory", false], ["inputDirectory", "Input directory", false],
  ["outputDirectory", "Output directory", false], ["capabilities", "Verified capabilities", true],
  ["commands", "Manual execution instructions", true], ["environment", "Environment requirements", true],
] as const;

export default async function Engine({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const engine = id === "new" ? null : await db.animationEngine.findUnique({
    where: { id }, include: { channels: { orderBy: { name: "asc" } }, _count: { select: { productions: true } } },
  });
  if (id !== "new" && !engine) notFound();
  return <>
    <Heading title={engine?.name ?? "Register engine"} parent={{ href: "/engines", label: "Animation Engines" }}
      description="Record the repository location and verified manual instructions." />
    <Section title="Engine configuration" className="form-section">
      <StudioForm action={saveEngine.bind(null, engine?.id ?? null)} label={engine ? "Save engine" : "Register engine"}>
        <div className="form-grid">
          <Field name="name" label="Display name" value={engine?.name} required />
          <Field name="repositoryPath" label="Local repository path" value={engine?.repositoryPath} required hint="Use an absolute Windows or Linux path." />
          <Field name="gitUrl" label="Git repository URL" value={engine?.gitUrl} type="url" wide />
          {fields.map(([name, label, area]) => <Field key={name} name={name} label={label} value={engine?.[name]} area={area} wide={area} />)}
        </div>
      </StudioForm>
    </Section>
    {engine && <Section title="Compatible channels" link={{ href: "/channels", label: "Manage channels" }} className="form-section">
      {engine.channels.length ? <ul className="data-list">{engine.channels.map((channel) =>
        <li key={channel.id}><Dot color={channel.color} /><Link href={`/channels/${channel.id}`}>{channel.name}</Link></li>)}</ul>
        : <p className="section-note">Assign this engine from a channel profile.</p>}
    </Section>}
    {engine && <Section title="Remove engine" className="form-section">
      {engine._count.productions ? <p className="section-note">Reassign productions using this engine before removing it.</p> :
        <StudioForm action={removeRecord.bind(null, "engine", id)} label="Remove engine" variant="danger" confirm={`Remove ${engine.name}? This cannot be undone.`} />}
    </Section>}
  </>;
}
