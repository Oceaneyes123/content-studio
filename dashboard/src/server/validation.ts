import { posix, win32 } from "node:path";
import { z } from "zod";
import { platforms, priorities, researchStatuses, stageKeys, states, validateWorkflow } from "../domain/workflow";

const string = (max = 4000) => z.string().trim().max(max);
const title = string(160).min(1, "Enter a name or title.");
const optionalInteger = (max: number) => z.union([z.literal("").transform(() => null), z.coerce.number().int().positive().max(max)]);
export const priority = z.enum(priorities);
export const researchStatus = z.enum(researchStatuses);
export const stageState = z.enum(Object.keys(states) as [keyof typeof states, ...(keyof typeof states)[]]);

const webUrl = z.union([z.literal(""), z.url({ protocol: /^https?$/ })]);
const absolutePath = string(1500).refine((value) => {
  if (!value || /[\u0000-\u001f]/u.test(value)) return false;
  return /^[A-Za-z]:[/\\]/.test(value) && win32.isAbsolute(value) ||
    /^\\\\[^\\]+\\[^\\]+/.test(value) || posix.isAbsolute(value);
}, "Enter an absolute Windows or Linux path.");

const optionalPath = z.union([z.literal(""), absolutePath]);
const keys = z.array(z.enum(stageKeys)).refine(validateWorkflow, "Use unique stage keys. Start with IDEA, include BRIEF and READY_TO_PUBLISH, and end with PUBLISHED.");
const list = z.array(z.string().trim().min(1).max(120)).max(100).transform((values) => [...new Set(values)]);

export const ideaSchema = z.object({
  title, description: string(), sourceUrl: webUrl, notes: string(), channelId: string(100),
  platform: z.enum(["", ...platforms]), formatId: string(100), category: string(100),
  tags: string(500), priority, audience: string(500), researchStatus,
});

export const productionSchema = z.object({
  title, channelId: string(100).min(1, "Select a channel."), platform: z.enum(platforms),
  formatId: string(100).min(1, "Select a format."), engineId: string(100),
  priority, nextAction: string(240), blockers: string(1000),
  publishAt: z.union([z.literal(""), z.iso.date()]),
});

export const briefSchema = z.object({
  topic: string(), angle: string(), audience: string(), payoff: string(), mainMessage: string(),
  durationSeconds: optionalInteger(86400), constraints: string(), references: string(), skills: string(),
  formatId: string(100).min(1, "Select a format."),
});

export const sourceSchema = z.object({ title, url: webUrl, evidence: string(), claim: string(), status: researchStatus });

export const channelSchema = z.object({
  name: title, color: z.string().regex(/^#[a-f\d]{6}$/i, "Enter a six-digit hex color."),
  logoUrl: webUrl, url: webUrl, description: string(), mission: string(), niche: string(),
  audience: string(), countries: string(), language: string(), tone: string(),
  writingGuidelines: string(), pillars: string(), avoidTopics: string(), references: string(),
  frequency: string(), durationSeconds: optionalInteger(86400), targetWpm: optionalInteger(2000),
  writingSkills: string(), reviewSkills: string(), voiceProfiles: string(), defaultEngineId: string(100),
  platforms: z.array(z.enum(platforms)).min(1, "Choose at least one platform."),
  formatIds: list, engineIds: list, workflow: keys,
});

export const engineSchema = z.object({
  name: title, description: string(), repositoryPath: absolutePath, gitUrl: webUrl,
  platforms: string(), aspectRatios: string(), resolutions: string(), styles: string(),
  schemaVersions: string(), storyboardSkill: string(), agentConfig: string(),
  workingDirectory: optionalPath, inputDirectory: optionalPath, outputDirectory: optionalPath,
  commands: string(), environment: string(), capabilities: string(),
});

export const settingsSchema = z.object({
  workspacePath: optionalPath,
  timeZone: string(80).refine((zone) => {
    try { new Intl.DateTimeFormat("en", { timeZone: zone }); return true; } catch { return false; }
  }, "Enter an IANA time zone, such as Asia/Manila."),
});
