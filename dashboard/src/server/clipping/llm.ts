import type { LlmProvider } from "../../domain/clipping";
import { databasePath } from "../database-path";
import { db } from "../db";
import { clippingSecretVault } from "../vault";
import { extractedBriefSchema, type ExtractedBrief } from "./validation";

const ENV_KEYS: Partial<Record<LlmProvider, string>> = {
  gemini: "GEMINI_API_KEY",
  openai: "OPENAI_API_KEY",
  anthropic: "ANTHROPIC_API_KEY",
};

const VAULT_KEYS = {
  gemini: "gemini-api-key",
  openai: "openai-api-key",
  anthropic: "anthropic-api-key",
} as const;

export const DEFAULT_MODELS: Record<LlmProvider, string> = {
  gemini: "gemini-2.5-flash",
  openai: "gpt-4.1-mini",
  anthropic: "claude-sonnet-4-5",
  ollama: "qwen2.5:14b",
};

export class LlmConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LlmConfigError";
  }
}

export async function getContextModel() {
  const settings = await db.settings.findUnique({ where: { id: "workspace" } });
  const providerRaw = (process.env.CLIPPING_LLM_PROVIDER || settings?.defaultLlmProvider || "gemini").toLowerCase();
  const provider = (["gemini", "openai", "anthropic", "ollama"].includes(providerRaw) ? providerRaw : "gemini") as LlmProvider;
  const model = process.env.CLIPPING_LLM_MODEL || settings?.defaultLlmModel || DEFAULT_MODELS[provider];

  return { provider, model };
}

export async function resolveLlmConfig(): Promise<{ provider: LlmProvider; model: string; apiKey: string | null }> {
  const { provider, model } = await getContextModel();
  if (provider === "ollama") return { provider, model, apiKey: null };

  const envName = ENV_KEYS[provider];
  const envKey = envName ? process.env[envName]?.trim() : "";
  if (envKey) return { provider, model, apiKey: envKey };

  try {
    const vault = clippingSecretVault(databasePath);
    const stored = await vault.getSecret(VAULT_KEYS[provider]);
    if (stored?.trim()) return { provider, model, apiKey: stored.trim() };
  } catch {
    // Vault unavailable (non-Windows or uninitialized) -> handled below.
  }

  return { provider, model, apiKey: null };
}

function stripJsonFence(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return match ? match[1].trim() : trimmed;
}

const BRIEF_SYSTEM_PROMPT = `You extract structured campaign rules from raw Content Rewards / clipping campaign briefs.
Return ONLY valid JSON matching the exact schema keys below. Do NOT invent numbers not stated in the brief; use null when a number is absent or ambiguous, and explain ambiguity in "confidenceNotes".
Required JSON shape:
{
  "name": string,
  "brand": string,
  "niche": string,
  "targetPlatforms": array of "TikTok" | "Instagram" | "YouTube",
  "rpmUsd": number | null,
  "minPayoutUsd": number | null,
  "maxPayoutPerClipUsd": number | null,
  "totalBudgetUsd": number | null,
  "remainingBudgetUsd": number | null,
  "audienceCountries": string,
  "eligibilityRules": string,
  "minDurationSeconds": number | null,
  "maxDurationSeconds": number | null,
  "requiredHashtags": string,
  "requiredDisclosure": string,
  "brandingNotes": string,
  "allowJumpCuts": boolean,
  "allowZooms": boolean,
  "allowOverlays": boolean,
  "allowBackgroundMusic": boolean,
  "editingRestrictions": string,
  "submissionMode": "POST_THEN_SUBMIT" | "DRAFT_APPROVAL_FIRST" | "OWNED_REPURPOSE",
  "submitWindowMinutes": number | null,
  "effortTier": 1 | 2 | 3,
  "expiresDate": "YYYY-MM-DD" or "",
  "confidenceNotes": string
}`;

export async function callJsonLlmWithMeta(
  systemPrompt: string,
  userPrompt: string,
  config?: Awaited<ReturnType<typeof resolveLlmConfig>>,
): Promise<{ text: string; provider: LlmProvider; model: string }> {
  const { provider, model, apiKey } = config ?? await resolveLlmConfig();
  if (provider !== "ollama" && !apiKey) {
    throw new LlmConfigError(
      `No API key configured for ${provider}. Save it in Clipping Studio → Settings (encrypted via Windows DPAPI) or enter campaign fields manually.`,
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45_000);
  try {
    if (provider === "gemini") {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey!)}`;
      const res = await fetch(url, {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: "user", parts: [{ text: userPrompt }] }],
          generationConfig: { responseMimeType: "application/json", temperature: 0.1 },
        }),
      });
      if (!res.ok) throw new LlmConfigError(`Gemini request failed (${res.status}). Check your API key and model name.`);
      const data = await res.json();
      return { text: String(data?.candidates?.[0]?.content?.parts?.[0]?.text ?? ""), provider, model };
    }

    if (provider === "openai") {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model,
          temperature: 0.1,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
        }),
      });
      if (!res.ok) throw new LlmConfigError(`OpenAI request failed (${res.status}). Check your API key and model name.`);
      const data = await res.json();
      return { text: String(data?.choices?.[0]?.message?.content ?? ""), provider, model };
    }

    if (provider === "anthropic") {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey!,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model,
          max_tokens: 2000,
          temperature: 0.1,
          system: systemPrompt,
          messages: [{ role: "user", content: userPrompt }],
        }),
      });
      if (!res.ok) throw new LlmConfigError(`Anthropic request failed (${res.status}). Check your API key and model name.`);
      const data = await res.json();
      return { text: String(data?.content?.[0]?.text ?? ""), provider, model };
    }

    const base = (process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434").replace(/\/$/, "");
    const res = await fetch(`${base}/api/chat`, {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        stream: false,
        format: "json",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });
    if (!res.ok) throw new LlmConfigError(`Ollama request failed (${res.status}). Verify Ollama is running locally.`);
    const data = await res.json();
    return { text: String(data?.message?.content ?? ""), provider, model };
  } finally {
    clearTimeout(timeout);
  }
}

async function callJsonLlm(systemPrompt: string, userPrompt: string): Promise<string> {
  return (await callJsonLlmWithMeta(systemPrompt, userPrompt)).text;
}

export async function extractCampaignBriefWithLlm(rawBriefText: string): Promise<ExtractedBrief> {
  const raw = rawBriefText.trim();
  if (raw.length < 20) {
    throw new LlmConfigError("Paste at least a short paragraph of the campaign brief to extract fields.");
  }
  const text = await callJsonLlm(BRIEF_SYSTEM_PROMPT, raw.slice(0, 18_000));
  let parsed: unknown;
  try {
    parsed = JSON.parse(stripJsonFence(text));
  } catch {
    throw new LlmConfigError("The AI provider returned invalid JSON. Try again or fill fields manually.");
  }
  const result = extractedBriefSchema.safeParse(parsed);
  if (!result.success) {
    throw new LlmConfigError("Extracted brief did not match the expected schema. Fill fields manually.");
  }
  return result.data;
}
