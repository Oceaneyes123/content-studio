export const CLIPPING_PLATFORMS = ["TikTok", "Instagram", "YouTube"] as const;
export type ClippingPlatform = (typeof CLIPPING_PLATFORMS)[number];

export const LLM_PROVIDERS = ["gemini", "openai", "anthropic", "ollama"] as const;
export type LlmProvider = (typeof LLM_PROVIDERS)[number];

export const CAPTION_TEMPLATES = [
  { id: "hormozi-pop", label: "Hormozi Pop (2–3 words)", wordsPerCard: 3, hint: "Bold uppercase highlight pop for high-retention hooks." },
  { id: "clean-pill", label: "Clean Pill (3 words)", wordsPerCard: 3, hint: "Crisp dark backing pill with active accent word." },
  { id: "podcast-minimal", label: "Podcast Minimal (4–6 words)", wordsPerCard: 5, hint: "Readable sentence-case phrases for commentary clips." },
] as const;

export const FRAMING_MODES = [
  { id: "AUTO_ACTIVE_SPEAKER", label: "Auto Active Speaker" },
  { id: "SPLIT_TWO_SPEAKER", label: "2-Speaker Split (Top/Bottom)" },
  { id: "STATIC_MANUAL", label: "Static Manual Crop" },
  { id: "CENTER_CARD_16_9", label: "16:9 Fitted Center Card" },
] as const;

export const REJECTION_TAGS = [
  "Weak hook",
  "Needs context",
  "Off-brief",
  "Audio issue",
  "Duplicate moment",
] as const;

export const SAFE_ZONE_BOUNDS = {
  width: 1080,
  height: 1920,
  marginL: 84,
  marginR: 164,
  marginV: 440,
  captionTopY: 1360,
  captionBottomY: 1480,
} as const;

export type CampaignRankInput = {
  rpmCents: number;
  totalBudgetCents: number | null;
  remainingBudgetCents: number | null;
  geoFitScore: number;
  submissionMode: "POST_THEN_SUBMIT" | "DRAFT_APPROVAL_FIRST" | "OWNED_REPURPOSE";
  effortTier: number;
  status?: string;
  expiresAt?: Date | string | null;
};

export type CampaignPriorityBreakdown = {
  score: number;
  rpmUsd: number;
  budgetHealthFactor: number;
  budgetRemainingPct: number | null;
  geoFitFactor: number;
  approvalFrictionFactor: number;
  effortMultiplier: number;
};

export function effortMultiplierForTier(tier: number): number {
  if (tier <= 1) return 1.0;
  if (tier === 2) return 1.35;
  return 1.8;
}

export function computeCampaignPriority(input: CampaignRankInput, now = new Date()): CampaignPriorityBreakdown {
  const rpmUsd = Math.max(0, input.rpmCents) / 100;
  let budgetRemainingPct: number | null = null;
  let budgetHealthFactor = 1.0;
  if (input.totalBudgetCents && input.totalBudgetCents > 0 && input.remainingBudgetCents !== null) {
    budgetRemainingPct = Math.max(0, Math.min(100, (input.remainingBudgetCents / input.totalBudgetCents) * 100));
    if (budgetRemainingPct <= 0) budgetHealthFactor = 0.0;
    else if (budgetRemainingPct < 15) budgetHealthFactor = 0.45;
    else if (budgetRemainingPct < 30) budgetHealthFactor = 0.8;
    else budgetHealthFactor = 1.0;
  }
  const geoFitFactor = Math.max(0.25, Math.min(1.0, Number.isFinite(input.geoFitScore) ? input.geoFitScore : 1.0));
  const approvalFrictionFactor = input.submissionMode === "DRAFT_APPROVAL_FIRST" ? 0.8 : 1.0;
  const effortMultiplier = effortMultiplierForTier(input.effortTier);
  const inactive = input.status !== undefined && input.status !== "ACTIVE";
  const expiresAtDate = input.expiresAt ? new Date(input.expiresAt) : null;
  const expired = Boolean(expiresAtDate && Number.isFinite(expiresAtDate.getTime()) && expiresAtDate.getTime() <= now.getTime());
  if (inactive || expired) {
    return {
      score: 0,
      rpmUsd,
      budgetHealthFactor: expired ? 0 : budgetHealthFactor,
      budgetRemainingPct: budgetRemainingPct === null ? null : Math.round(budgetRemainingPct * 10) / 10,
      geoFitFactor,
      approvalFrictionFactor,
      effortMultiplier,
    };
  }
  const raw = (rpmUsd * budgetHealthFactor * geoFitFactor * approvalFrictionFactor) / effortMultiplier;
  return {
    score: Math.round(raw * 100) / 100,
    rpmUsd,
    budgetHealthFactor,
    budgetRemainingPct: budgetRemainingPct === null ? null : Math.round(budgetRemainingPct * 10) / 10,
    geoFitFactor,
    approvalFrictionFactor,
    effortMultiplier,
  };
}

export function estimateClipPayoutCents(input: {
  eligibleViews: number | bigint;
  rpmCents: number;
  minPayoutCents: number;
  maxPayoutPerClipCents?: number | null;
  remainingBudgetCents?: number | null;
  platformFeeBps?: number;
}): { grossCents: number; feeCents: number; netCents: number } {
  const views = typeof input.eligibleViews === "bigint" ? Number(input.eligibleViews) : input.eligibleViews;
  if (!Number.isFinite(views) || views <= 0 || input.rpmCents <= 0) {
    return { grossCents: 0, feeCents: 0, netCents: 0 };
  }
  let grossCents = Math.floor((views * input.rpmCents) / 1000);
  if (input.minPayoutCents > 0 && grossCents < input.minPayoutCents) {
    grossCents = 0;
  }
  if (input.maxPayoutPerClipCents && input.maxPayoutPerClipCents > 0) {
    grossCents = Math.min(grossCents, input.maxPayoutPerClipCents);
  }
  if (input.remainingBudgetCents !== null && input.remainingBudgetCents !== undefined && input.remainingBudgetCents >= 0) {
    grossCents = Math.min(grossCents, input.remainingBudgetCents);
  }
  const bps = Math.max(0, Math.min(5000, input.platformFeeBps ?? 0));
  const feeCents = Math.round((grossCents * bps) / 10000);
  return { grossCents, feeCents, netCents: Math.max(0, grossCents - feeCents) };
}

export function formatCents(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(Math.round(cents));
  return `${sign}$${(abs / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatMs(ms: number): string {
  const safe = Math.max(0, Math.round(ms));
  const totalSeconds = Math.floor(safe / 1000);
  const tenths = Math.floor((safe % 1000) / 100);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${tenths}`;
  }
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${tenths}`;
}

export function formatDurationSeconds(ms: number): string {
  return `${(Math.max(0, ms) / 1000).toFixed(1)}s`;
}

export function splitCsv(value: string): string[] {
  return value.split(",").map((part) => part.trim()).filter(Boolean);
}

export function splitTags(value: string): string[] {
  return value
    .split(/[\s,]+/)
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean);
}

export type SegmentRange = { inMs: number; outMs: number };

export function parseSegments(value: unknown, fallbackStartMs: number, fallbackEndMs: number): SegmentRange[] {
  if (!Array.isArray(value)) return [{ inMs: fallbackStartMs, outMs: fallbackEndMs }];
  const parsed: SegmentRange[] = [];
  for (const item of value) {
    if (
      item &&
      typeof item === "object" &&
      "inMs" in item &&
      "outMs" in item &&
      typeof item.inMs === "number" &&
      typeof item.outMs === "number" &&
      item.outMs > item.inMs
    ) {
      parsed.push({ inMs: Math.round(item.inMs), outMs: Math.round(item.outMs) });
    }
  }
  return parsed.length ? parsed : [{ inMs: fallbackStartMs, outMs: fallbackEndMs }];
}

export function totalSegmentsDurationMs(segments: SegmentRange[]): number {
  return segments.reduce((sum, seg) => sum + Math.max(0, seg.outMs - seg.inMs), 0);
}

export type ComplianceCheckItem = {
  id: string;
  label: string;
  kind: "auto" | "human";
  passed: boolean;
  detail: string;
};

export type ComplianceResult = {
  passed: boolean;
  checks: ComplianceCheckItem[];
  blockers: string[];
};

export function containsExactToken(haystack: string, token: string): boolean {
  const target = token.trim().toLowerCase();
  if (!target) return true;
  const escaped = target.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`(?:^|[\\s,.;:!?()\\[\\]"'])${escaped}(?=$|[\\s,.;:!?()\\[\\]"'])`, "i");
  return pattern.test(haystack.toLowerCase());
}

export function evaluateClipCompliance(input: {
  segments: SegmentRange[];
  suggestedCaption: string;
  suggestedHashtags: string;
  disclosureText: string;
  hookBannerText: string;
  humanMeaningVerified: boolean;
  watermarkExists?: boolean;
  now?: Date;
  campaign: {
    status: string;
    expiresAt?: Date | string | null;
    briefConfirmedAt: Date | null;
    minDurationMs: number;
    maxDurationMs: number;
    allowJumpCuts: boolean;
    allowOverlays: boolean;
    allowBackgroundMusic: boolean;
    requiredHashtags: string;
    requiredDisclosure: string;
    watermarkAssetPath: string;
    submissionMode: string;
  } | null;
}): ComplianceResult {
  const durationMs = totalSegmentsDurationMs(input.segments);
  const copyBlob = `${input.suggestedCaption}\n${input.suggestedHashtags}\n${input.disclosureText}`;
  const now = input.now ?? new Date();
  const checks: ComplianceCheckItem[] = [];

  if (!input.campaign) {
    checks.push({
      id: "duration",
      label: "Duration valid (5s–180s)",
      kind: "auto",
      passed: durationMs >= 5000 && durationMs <= 180000,
      detail: `Clip duration is ${formatDurationSeconds(durationMs)}.`,
    });
    checks.push({
      id: "human_meaning",
      label: "Verified clip preserves speaker meaning",
      kind: "human",
      passed: input.humanMeaningVerified,
      detail: input.humanMeaningVerified ? "Operator confirmed editorial accuracy." : "Confirm before final export.",
    });
  } else {
    const c = input.campaign;
    const isConfirmed = Boolean(c.briefConfirmedAt);
    checks.push({
      id: "brief_confirmed",
      label: "Campaign brief confirmed",
      kind: "auto",
      passed: isConfirmed,
      detail: isConfirmed ? "Operator confirmed campaign rules." : "Confirm the campaign brief in Campaigns before exporting.",
    });

    const expiryDate = c.expiresAt ? new Date(c.expiresAt) : null;
    const notExpired = !expiryDate || !Number.isFinite(expiryDate.getTime()) || expiryDate.getTime() > now.getTime();
    const isActive = c.status === "ACTIVE" && notExpired;
    checks.push({
      id: "campaign_active",
      label: "Campaign is active and unexpired",
      kind: "auto",
      passed: isActive,
      detail: isActive
        ? "Campaign is currently accepting submissions."
        : !notExpired
          ? `Campaign expired on ${expiryDate?.toISOString().slice(0, 10)}.`
          : `Campaign status is ${c.status}. Activate it before exporting.`,
    });

    const minOk = durationMs >= c.minDurationMs;
    const maxOk = durationMs <= c.maxDurationMs;
    checks.push({
      id: "duration",
      label: `Duration within ${formatDurationSeconds(c.minDurationMs)}–${formatDurationSeconds(c.maxDurationMs)}`,
      kind: "auto",
      passed: minOk && maxOk,
      detail: `Current duration: ${formatDurationSeconds(durationMs)}.`,
    });

    const jumpCutsOk = c.allowJumpCuts || input.segments.length <= 1;
    checks.push({
      id: "jump_cuts",
      label: "Jump cuts respect campaign rules",
      kind: "auto",
      passed: jumpCutsOk,
      detail: c.allowJumpCuts
        ? `Jump cuts allowed (${input.segments.length} segment${input.segments.length === 1 ? "" : "s"}).`
        : jumpCutsOk
          ? "Single continuous cut."
          : `Campaign forbids jump cuts, but clip has ${input.segments.length} segments.`,
    });

    const overlaysOk = c.allowOverlays || !input.hookBannerText.trim();
    checks.push({
      id: "overlays",
      label: "Text overlays respect campaign rules",
      kind: "auto",
      passed: overlaysOk,
      detail: c.allowOverlays
        ? "Overlays allowed."
        : overlaysOk
          ? "No hook banner overlay active."
          : "Remove the hook banner text; campaign forbids overlays.",
    });

    const requiredTags = splitTags(c.requiredHashtags);
    const missingTags = requiredTags.filter((tag) => !containsExactToken(copyBlob, tag));
    checks.push({
      id: "hashtags",
      label: "Required hashtags present",
      kind: "auto",
      passed: missingTags.length === 0,
      detail: missingTags.length === 0
        ? requiredTags.length ? `All ${requiredTags.length} required hashtag(s) included.` : "No required hashtags."
        : `Missing: ${missingTags.join(", ")}`,
    });

    const disclosureReq = c.requiredDisclosure.trim();
    const disclosureOk = !disclosureReq || containsExactToken(copyBlob, disclosureReq);
    checks.push({
      id: "disclosure",
      label: "Sponsorship disclosure included",
      kind: "auto",
      passed: disclosureOk,
      detail: disclosureOk
        ? disclosureReq ? `Includes "${c.requiredDisclosure}".` : "No disclosure string required."
        : `Include "${c.requiredDisclosure}" as a standalone token in disclosure or caption.`,
    });

    if (c.watermarkAssetPath.trim()) {
      const wmOk = input.watermarkExists === true;
      checks.push({
        id: "watermark",
        label: "Brand watermark asset exists",
        kind: "auto",
        passed: wmOk,
        detail: wmOk
          ? "Watermark PNG verified and will be composited on export."
          : "Configured watermark asset path was not found or is outside allowed directories.",
      });
    }

    checks.push({
      id: "safe_margins",
      label: "1080×1920 safe margins locked",
      kind: "auto",
      passed: true,
      detail: `Captions constrained to MarginV=${SAFE_ZONE_BOUNDS.marginV}, MarginR=${SAFE_ZONE_BOUNDS.marginR}.`,
    });

    checks.push({
      id: "human_meaning",
      label: "Verified clip preserves speaker meaning",
      kind: "human",
      passed: input.humanMeaningVerified,
      detail: input.humanMeaningVerified
        ? "Operator confirmed no misleading edits."
        : "Check the box after reviewing the preview.",
    });
  }

  const blockers = checks.filter((item) => !item.passed).map((item) => `${item.label}: ${item.detail}`);
  return { passed: blockers.length === 0, checks, blockers };
}

export function durationBucketLabel(durationMs: number): string {
  const sec = durationMs / 1000;
  if (sec < 25) return "<25s";
  if (sec < 45) return "25–45s";
  if (sec < 60) return "45–60s";
  return "60s+";
}

export function extractCampaignKeywords(text: string): string {
  return text.trim().replace(/\s+/g, " ").slice(0, 120);
}

export function computeMedian(values: number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

export function computeSubmissionCountdown(deadlineAt: Date | null, now = new Date()): {
  label: string;
  urgent: boolean;
  overdue: boolean;
} | null {
  if (!deadlineAt) return null;
  const diffMs = deadlineAt.getTime() - now.getTime();
  const absMin = Math.floor(Math.abs(diffMs) / 60_000);
  const hours = Math.floor(absMin / 60);
  const mins = absMin % 60;
  const pretty = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  if (diffMs <= 0) return { label: `Overdue by ${pretty}`, urgent: true, overdue: true };
  return { label: `${pretty} left`, urgent: diffMs <= 30 * 60_000, overdue: false };
}

export const JOB_STATUS_LABELS: Record<string, string> = {
  QUEUED: "Queued",
  CLAIMED: "Claimed",
  RUNNING: "Running",
  SUCCEEDED: "Succeeded",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
};

export const JOB_TYPE_LABELS: Record<string, string> = {
  INGEST_PROBE: "Probe video",
  EXTRACT_TRANSCRIBE: "Extract audio & transcribe",
  ANALYZE_SCENES_FACES: "Detect cuts & faces",
  RECOMMEND_CANDIDATES: "Rank highlight candidates",
  RENDER_PREVIEW: "Render 540p preview",
  RENDER_FINAL: "Render 1080p final",
};

export const APPROVAL_STATUS_LABELS: Record<string, string> = {
  DRAFT_SUBMITTED: "Draft submitted",
  READY_TO_POST: "Ready to post",
  POSTED_UNSUBMITTED: "Posted (submit link!)",
  SUBMITTED_PENDING: "Submitted / pending",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  SETTLED: "Settled",
};

export const CAMPAIGN_STATUS_LABELS: Record<string, string> = {
  DRAFT: "Draft",
  ACTIVE: "Active",
  PAUSED: "Paused",
  EXPIRED: "Expired",
  EXHAUSTED: "Exhausted",
};
