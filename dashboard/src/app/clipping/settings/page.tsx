import { Field, StudioForm } from "@/components/form";
import { Heading, Section } from "@/components/ui";
import { LLM_PROVIDERS } from "@/domain/clipping";
import { WorkerTokenPanel } from "@/features/clipping/settings-secrets";
import { saveClippingSettingsAction, saveVaultSecretAction } from "@/server/clipping/actions";
import { resolveClippingMediaRoot } from "@/server/clipping/paths";
import { databasePath } from "@/server/database-path";
import { db } from "@/server/db";
import { clippingSecretVault } from "@/server/vault";

export default async function ClippingSettingsPage() {
  const settings = await db.settings.findUnique({ where: { id: "workspace" } });
  const mediaRoot = await resolveClippingMediaRoot();
  const vault = clippingSecretVault(databasePath);

  const [hasGemini, hasOpenai, hasAnthropic, hasWorker] = await Promise.all([
    vault.hasSecret("gemini-api-key").catch(() => false),
    vault.hasSecret("openai-api-key").catch(() => false),
    vault.hasSecret("anthropic-api-key").catch(() => false),
    vault.hasSecret("worker-token").catch(() => false),
  ]);

  const llmSecrets = [
    { key: "gemini-api-key" as const, label: "Gemini API Key", saved: hasGemini || Boolean(process.env.GEMINI_API_KEY) },
    { key: "openai-api-key" as const, label: "OpenAI API Key", saved: hasOpenai || Boolean(process.env.OPENAI_API_KEY) },
    { key: "anthropic-api-key" as const, label: "Anthropic API Key", saved: hasAnthropic || Boolean(process.env.ANTHROPIC_API_KEY) },
  ];

  return (
    <>
      <Heading
        title="Clipping Settings"
        description="Configure private media storage outside Git, LLM provider selection, DPAPI-encrypted keys, and the local worker token."
      />

      <Section title="Media storage & AI defaults" className="form-section">
        <StudioForm action={saveClippingSettingsAction} label="Save clipping settings">
          <div className="form-grid">
            <Field
              name="clippingMediaRoot"
              label="Private media root"
              value={settings?.clippingMediaRoot ?? ""}
              placeholder={mediaRoot}
              wide
              hint={`Currently resolving to: ${mediaRoot}. Keep extracted WAVs, transcripts, and MP4 exports outside Git.`}
            />
            <Field
              name="defaultLlmProvider"
              label="Default LLM provider"
              value={settings?.defaultLlmProvider ?? "gemini"}
              options={LLM_PROVIDERS.map((p) => [p, p] as const)}
            />
            <Field
              name="defaultLlmModel"
              label="Default LLM model"
              value={settings?.defaultLlmModel ?? "gemini-2.5-flash"}
              hint="e.g. gemini-2.5-flash, gpt-4.1-mini, claude-sonnet-4-5, qwen2.5:14b"
            />
          </div>
        </StudioForm>
      </Section>

      <Section title="Protected LLM API keys (Windows DPAPI)" className="form-section">
        <p className="section-note">Keys are encrypted with Windows DPAPI (CurrentUser) outside SQLite and Git. They are never logged or shown back.</p>
        {llmSecrets.map((item) => (
          <div key={item.key} className="source-entry">
            <StudioForm action={saveVaultSecretAction.bind(null, item.key)} label={`Save ${item.label}`}>
              <div className="form-grid">
                <Field
                  name="secretValue"
                  label={`${item.label} (${item.saved ? "Configured" : "Not set"})`}
                  type="password"
                  placeholder={item.saved ? "Enter new key to replace" : "Paste API key"}
                  wide
                />
                <label className="check wide">
                  <input type="checkbox" name="clearSecret" value="1" /> Clear stored key
                </label>
              </div>
            </StudioForm>
          </div>
        ))}
      </Section>

      <Section title="Local Python media worker" className="form-section">
        <p className="section-note">
          Run <code>python -m clipping.worker --doctor</code> to inspect CUDA/NVENC/FFmpeg status on your GTX 1650 SUPER.
        </p>
        <WorkerTokenPanel hasToken={hasWorker || Boolean(process.env.CLIPPING_WORKER_TOKEN)} />
      </Section>
    </>
  );
}
