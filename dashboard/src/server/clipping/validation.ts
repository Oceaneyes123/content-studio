import { posix, win32 } from "node:path";
import { z } from "zod";
import { CLIPPING_PLATFORMS, LLM_PROVIDERS } from "../../domain/clipping";

const str = (max = 4000) => z.string().trim().max(max);
const webUrl = z.union([z.literal(""), z.url({ protocol: /^https?$/ })]);
const absPath = str(1500).refine((value) => {
  if (!value || /[\u0000-\u001f]/u.test(value)) return false;
  return (
    (/^[A-Za-z]:[/\\]/.test(value) && win32.isAbsolute(value)) ||
    /^\\\\[^\\]+\\[^\\]+/.test(value) ||
    posix.isAbsolute(value)
  );
}, "Enter an absolute Windows or Linux path.");
const optAbsPath = z.union([z.literal(""), absPath]);

const optionalInt = (min: number, max: number) =>
  z.union([
    z.literal("").transform(() => null),
    z.null(),
    z.undefined().transform(() => null),
    z.coerce.number().int().min(min).max(max),
  ]);

const moneyDollarsToCents = z.union([
  z.literal("").transform(() => 0),
  z.coerce.number().min(0).max(1_000_000).transform((val) => Math.round(val * 100)),
]);

const optionalMoneyDollarsToCents = z.union([
  z.literal("").transform(() => null),
  z.null(),
  z.undefined().transform(() => null),
  z.coerce.number().min(0).max(10_000_000).transform((val) => Math.round(val * 100)),
]);

export const campaignStatusSchema = z.enum(["DRAFT", "ACTIVE", "PAUSED", "EXPIRED", "EXHAUSTED"]);
export const submissionModeSchema = z.enum(["POST_THEN_SUBMIT", "DRAFT_APPROVAL_FIRST", "OWNED_REPURPOSE"]);
export const framingModeSchema = z.enum([
  "AUTO_ACTIVE_SPEAKER",
  "SPLIT_TWO_SPEAKER",
  "STATIC_MANUAL",
  "CENTER_CARD_16_9",
]);
export const approvalStatusSchema = z.enum([
  "DRAFT_SUBMITTED",
  "READY_TO_POST",
  "POSTED_UNSUBMITTED",
  "SUBMITTED_PENDING",
  "APPROVED",
  "REJECTED",
  "SETTLED",
]);

export const campaignFormSchema = z
  .object({
    name: str(160).min(1, "Enter a campaign name."),
    brand: str(120).min(1, "Enter the brand or creator name."),
    campaignUrl: webUrl,
    niche: str(100),
    targetPlatforms: z.array(z.enum(CLIPPING_PLATFORMS)).min(1, "Select at least one platform."),
    status: campaignStatusSchema.default("DRAFT"),
    expiresAt: z.union([z.literal(""), z.iso.date()]),
    rpmDollars: moneyDollarsToCents,
    minPayoutDollars: moneyDollarsToCents,
    maxPayoutPerClipDollars: optionalMoneyDollarsToCents,
    totalBudgetDollars: optionalMoneyDollarsToCents,
    remainingBudgetDollars: optionalMoneyDollarsToCents,
    platformFeePct: z.union([
      z.literal("").transform(() => 0),
      z.coerce.number().min(0).max(50).transform((v) => Math.round(v * 100)),
    ]),
    audienceCountries: str(300),
    eligibilityRules: str(2000),
    minDurationSeconds: z.coerce.number().min(5).max(300).transform((v) => Math.round(v * 1000)),
    maxDurationSeconds: z.coerce.number().min(5).max(600).transform((v) => Math.round(v * 1000)),
    requiredHashtags: str(500),
    requiredDisclosure: str(200),
    watermarkAssetPath: optAbsPath,
    brandingNotes: str(1000),
    allowJumpCuts: z.boolean().default(true),
    allowZooms: z.boolean().default(true),
    allowOverlays: z.boolean().default(true),
    allowBackgroundMusic: z.boolean().default(false),
    editingRestrictions: str(2000),
    submissionMode: submissionModeSchema.default("POST_THEN_SUBMIT"),
    submitWindowMinutes: optionalInt(1, 10080),
    effortTier: z.coerce.number().int().min(1).max(3).default(2),
    geoFitScore: z.coerce.number().min(0.25).max(1.0).default(1.0),
    rawBriefText: str(20000),
    confirmBrief: z.boolean().default(false),
  })
  .refine((data) => data.minDurationSeconds < data.maxDurationSeconds, {
    message: "Min duration must be strictly less than max duration.",
    path: ["maxDurationSeconds"],
  });

export const extractedBriefSchema = z.object({
  name: z.string().trim().max(160).default(""),
  brand: z.string().trim().max(120).default(""),
  niche: z.string().trim().max(100).default(""),
  targetPlatforms: z.array(z.enum(CLIPPING_PLATFORMS)).default(["TikTok", "Instagram", "YouTube"]),
  rpmUsd: z.number().min(0).max(1000).nullable().default(null),
  minPayoutUsd: z.number().min(0).max(100000).nullable().default(null),
  maxPayoutPerClipUsd: z.number().min(0).max(100000).nullable().default(null),
  totalBudgetUsd: z.number().min(0).max(10000000).nullable().default(null),
  remainingBudgetUsd: z.number().min(0).max(10000000).nullable().default(null),
  audienceCountries: z.string().trim().max(300).default(""),
  eligibilityRules: z.string().trim().max(2000).default(""),
  minDurationSeconds: z.number().min(5).max(300).nullable().default(null),
  maxDurationSeconds: z.number().min(5).max(600).nullable().default(null),
  requiredHashtags: z.string().trim().max(500).default(""),
  requiredDisclosure: z.string().trim().max(200).default("#ad"),
  brandingNotes: z.string().trim().max(1000).default(""),
  allowJumpCuts: z.boolean().default(true),
  allowZooms: z.boolean().default(true),
  allowOverlays: z.boolean().default(true),
  allowBackgroundMusic: z.boolean().default(false),
  editingRestrictions: z.string().trim().max(2000).default(""),
  submissionMode: submissionModeSchema.default("POST_THEN_SUBMIT"),
  submitWindowMinutes: z.number().int().min(1).max(10080).nullable().default(null),
  effortTier: z.number().int().min(1).max(3).default(2),
  expiresDate: z.string().trim().max(20).default(""),
  confidenceNotes: z.string().trim().max(1000).default(""),
});

export type ExtractedBrief = z.infer<typeof extractedBriefSchema>;

export const sourceIngestSchema = z.object({
  title: str(160).min(1, "Enter a source title."),
  originType: z.enum(["CAMPAIGN_AUTHORIZED", "OWNED_CHANNEL"]).default("CAMPAIGN_AUTHORIZED"),
  channelId: str(100),
  defaultCampaignId: str(100),
  sourceUrl: webUrl,
  creatorAttribution: str(200),
  localFilePath: absPath,
  rightsAttested: z.literal(true, {
    error: "Confirm this footage is authorized by the campaign brief or owned by your studio.",
  }),
  autoRecommend: z.boolean().default(true),
});

export const clippingSettingsSchema = z.object({
  clippingMediaRoot: optAbsPath,
  defaultLlmProvider: z.enum(LLM_PROVIDERS),
  defaultLlmModel: str(120).min(1, "Enter a model name."),
});

export const workerClaimSchema = z.object({
  workerId: str(120).min(1),
  capabilities: z.array(str(40)).max(20).default([]),
});

export const workerHeartbeatSchema = z.object({
  jobId: str(120).min(1),
  leaseId: str(120).min(1),
  progressPct: z.coerce.number().int().min(0).max(100).default(0),
  stageLabel: str(200).default(""),
  logPath: str(500).default(""),
});

export const workerCompleteSchema = z.object({
  jobId: str(120).min(1),
  leaseId: str(120).min(1),
  result: z.record(z.string(), z.unknown()).default({}),
  logPath: str(500).default(""),
});

export const workerFailSchema = z.object({
  jobId: str(120).min(1),
  leaseId: str(120).min(1),
  errorCode: str(80).default("WORKER_ERROR"),
  message: str(1000).default("Worker job failed."),
  retryable: z.boolean().default(false),
  logPath: str(500).default(""),
});

export const workerLlmSchema = z.object({
  jobId: str(120).min(1),
  leaseId: str(120).min(1),
  systemPrompt: str(8000).min(1),
  userPrompt: str(120_000).min(1),
});

export const submissionCreateSchema = z.object({
  clipExport: str(200).regex(/^[^:]+:[1-9][0-9]{0,9}:[a-f0-9]{64}$/, "Select a current verified export.")
    .transform(value => {
      const [clipProjectId, revision, sha256] = value.split(":");
      return { clipProjectId, revision: Number(revision), sha256 };
    }),
  platform: z.enum(CLIPPING_PLATFORMS),
  accountHandle: str(120).default(""),
  notes: str(1000).default(""),
});

export const submissionUpdateSchema = z.object({
  submissionId: str(120).min(1),
  approvalStatus: approvalStatusSchema,
  postUrl: webUrl,
  campaignSubmitUrl: webUrl,
  accountHandle: str(120).default(""),
  rejectionReason: str(500).default(""),
  organicViews: z.coerce.number().int().min(0).max(1_000_000_000).default(0),
  eligibleViews: z.coerce.number().int().min(0).max(1_000_000_000).default(0),
  likes: z.coerce.number().int().min(0).max(1_000_000_000).default(0),
  comments: z.coerce.number().int().min(0).max(1_000_000_000).default(0),
  shares: z.coerce.number().int().min(0).max(1_000_000_000).default(0),
  settledPayoutDollars: moneyDollarsToCents,
  settledFeeDollars: moneyDollarsToCents,
  payoutReference: str(200).default(""),
  markPostedNow: z.boolean().default(false),
  markSubmittedNow: z.boolean().default(false),
  markSettledNow: z.boolean().default(false),
  notes: str(1000).default(""),
});

export const clipEditsSchema = z.object({
  title: str(160).min(1),
  startMs: z.coerce.number().int().min(0),
  endMs: z.coerce.number().int().min(1000),
  framingMode: framingModeSchema,
  captionTemplate: str(60).min(1),
  hookBannerText: str(120).default(""),
  denoiseAudio: z.boolean().default(false),
  targetLufs: z.coerce.number().min(-24).max(-9).default(-14),
  suggestedTitle: str(200).default(""),
  suggestedCaption: str(2200).default(""),
  suggestedHashtags: str(500).default(""),
  disclosureText: str(200).default("#ad"),
  humanMeaningVerified: z.boolean().default(false),
  manualCropX: z.coerce.number().min(0).max(1).optional(),
  captionOverridesJson: z.string().max(100_000).optional(),
  segmentsJson: z.string().max(50_000).optional(),
  elapsedSeconds: z.coerce.number().int().min(0).max(3600).default(0),
});
