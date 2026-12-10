import { Field, StudioForm } from "@/components/form";
import { Heading, Section } from "@/components/ui";
import { saveSettings } from "@/server/actions";
import { db } from "@/server/db";
import { databasePath } from "@/server/database-path";

export default async function Settings() {
  const settings = await db.settings.findUnique({ where: { id: "workspace" } });
  return <>
    <Heading title="Settings" description="Configure this local Content Studio instance." />
    <Section title="Shared workspace" className="form-section">
      <StudioForm action={saveSettings} label="Save settings">
        <div className="form-grid">
          <Field name="workspacePath" label="Workspace folder" value={settings?.workspacePath} placeholder="E:\\Projects\\Content-Creation\\workspace" wide
            hint="Optional absolute path for production handoffs and future artifact storage." />
          <Field name="timeZone" label="Workspace time zone" value={settings?.timeZone ?? "Asia/Manila"} required hint="Use an IANA name, such as Asia/Manila." />
        </div>
      </StudioForm>
    </Section>
    <Section title="Database" className="form-section">
      <dl className="details"><dt>SQLite file</dt><dd><code>{databasePath}</code></dd>
        <dt>Backup</dt><dd>Stop the app and copy the database file and workspace folder to a backup location.</dd></dl>
    </Section>
  </>;
}
