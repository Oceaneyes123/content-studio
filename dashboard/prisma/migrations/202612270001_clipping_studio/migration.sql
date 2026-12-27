-- CreateTable
CREATE TABLE "ClippingCampaign" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "brand" TEXT NOT NULL,
    "campaignUrl" TEXT NOT NULL DEFAULT '',
    "niche" TEXT NOT NULL DEFAULT '',
    "targetPlatforms" TEXT NOT NULL DEFAULT 'TikTok,Instagram,YouTube',
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "expiresAt" DATETIME,
    "rpmCents" INTEGER NOT NULL DEFAULT 0,
    "minPayoutCents" INTEGER NOT NULL DEFAULT 0,
    "maxPayoutPerClipCents" INTEGER,
    "totalBudgetCents" INTEGER,
    "remainingBudgetCents" INTEGER,
    "platformFeeBps" INTEGER NOT NULL DEFAULT 0,
    "audienceCountries" TEXT NOT NULL DEFAULT '',
    "eligibilityRules" TEXT NOT NULL DEFAULT '',
    "minDurationMs" INTEGER NOT NULL DEFAULT 15000,
    "maxDurationMs" INTEGER NOT NULL DEFAULT 60000,
    "requiredHashtags" TEXT NOT NULL DEFAULT '',
    "requiredDisclosure" TEXT NOT NULL DEFAULT '#ad',
    "watermarkAssetPath" TEXT NOT NULL DEFAULT '',
    "brandingNotes" TEXT NOT NULL DEFAULT '',
    "allowJumpCuts" BOOLEAN NOT NULL DEFAULT true,
    "allowZooms" BOOLEAN NOT NULL DEFAULT true,
    "allowOverlays" BOOLEAN NOT NULL DEFAULT true,
    "allowBackgroundMusic" BOOLEAN NOT NULL DEFAULT false,
    "editingRestrictions" TEXT NOT NULL DEFAULT '',
    "submissionMode" TEXT NOT NULL DEFAULT 'POST_THEN_SUBMIT',
    "submitWindowMinutes" INTEGER,
    "effortTier" INTEGER NOT NULL DEFAULT 2,
    "geoFitScore" REAL NOT NULL DEFAULT 1.0,
    "rawBriefText" TEXT NOT NULL DEFAULT '',
    "briefConfirmedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "ClippingSource" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "originType" TEXT NOT NULL DEFAULT 'CAMPAIGN_AUTHORIZED',
    "channelId" TEXT,
    "defaultCampaignId" TEXT,
    "sourceUrl" TEXT NOT NULL DEFAULT '',
    "creatorAttribution" TEXT NOT NULL DEFAULT '',
    "rightsAttested" BOOLEAN NOT NULL DEFAULT false,
    "rightsAttestedAt" DATETIME,
    "localFilePath" TEXT NOT NULL,
    "fileSha256" TEXT NOT NULL,
    "fileSizeBytes" BIGINT NOT NULL DEFAULT 0,
    "durationMs" INTEGER NOT NULL DEFAULT 0,
    "width" INTEGER NOT NULL DEFAULT 0,
    "height" INTEGER NOT NULL DEFAULT 0,
    "fps" REAL NOT NULL DEFAULT 0,
    "audioWavPath" TEXT NOT NULL DEFAULT '',
    "audioSha256" TEXT NOT NULL DEFAULT '',
    "scenesJsonPath" TEXT NOT NULL DEFAULT '',
    "activeTranscriptId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ClippingSource_channelId_fkey" FOREIGN KEY ("channelId") REFERENCES "Channel" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ClippingTranscript" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sourceId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "audioSha256" TEXT NOT NULL,
    "asrModel" TEXT NOT NULL,
    "computeType" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "wordCount" INTEGER NOT NULL,
    "wordsJsonPath" TEXT NOT NULL,
    "segmentsJsonPath" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ClippingTranscript_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "ClippingSource" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ClipCandidate" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sourceId" TEXT NOT NULL,
    "transcriptId" TEXT NOT NULL,
    "campaignId" TEXT,
    "startMs" INTEGER NOT NULL,
    "endMs" INTEGER NOT NULL,
    "hookExcerpt" TEXT NOT NULL,
    "suggestedTitle" TEXT NOT NULL DEFAULT '',
    "hookCategory" TEXT NOT NULL DEFAULT '',
    "topicTag" TEXT NOT NULL DEFAULT '',
    "rationale" TEXT NOT NULL,
    "contextNote" TEXT NOT NULL DEFAULT '',
    "scoreOverall" REAL NOT NULL,
    "scoreHook" REAL NOT NULL,
    "scoreClarity" REAL NOT NULL,
    "scoreEmotion" REAL NOT NULL,
    "scorePayoff" REAL NOT NULL,
    "scorePacing" REAL NOT NULL,
    "scoreFreshness" REAL NOT NULL,
    "scoreRelevance" REAL NOT NULL,
    "overlapGroupId" TEXT,
    "maxOverlapIou" REAL NOT NULL DEFAULT 0,
    "llmProvider" TEXT NOT NULL,
    "llmModel" TEXT NOT NULL,
    "promptHash" TEXT NOT NULL,
    "rankOrder" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'SUGGESTED',
    "rejectionReason" TEXT NOT NULL DEFAULT '',
    "triageSeconds" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ClipCandidate_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "ClippingSource" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ClipCandidate_transcriptId_fkey" FOREIGN KEY ("transcriptId") REFERENCES "ClippingTranscript" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ClipCandidate_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "ClippingCampaign" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ClipProject" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "candidateId" TEXT,
    "sourceId" TEXT NOT NULL,
    "campaignId" TEXT,
    "targetChannelId" TEXT,
    "transcriptVersionId" TEXT NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "title" TEXT NOT NULL,
    "startMs" INTEGER NOT NULL,
    "endMs" INTEGER NOT NULL,
    "segmentsJson" JSONB NOT NULL,
    "framingMode" TEXT NOT NULL DEFAULT 'AUTO_ACTIVE_SPEAKER',
    "framingDataPath" TEXT NOT NULL DEFAULT '',
    "manualFramingJson" JSONB,
    "captionTemplate" TEXT NOT NULL DEFAULT 'hormozi-pop',
    "captionOverridesJson" JSONB,
    "hookBannerText" TEXT NOT NULL DEFAULT '',
    "denoiseAudio" BOOLEAN NOT NULL DEFAULT false,
    "targetLufs" REAL NOT NULL DEFAULT -14.0,
    "previewVideoPath" TEXT NOT NULL DEFAULT '',
    "previewRevision" INTEGER NOT NULL DEFAULT 0,
    "exportVideoPath" TEXT NOT NULL DEFAULT '',
    "exportSha256" TEXT NOT NULL DEFAULT '',
    "exportDurationMs" INTEGER NOT NULL DEFAULT 0,
    "exportRevision" INTEGER NOT NULL DEFAULT 0,
    "suggestedTitle" TEXT NOT NULL DEFAULT '',
    "suggestedCaption" TEXT NOT NULL DEFAULT '',
    "suggestedHashtags" TEXT NOT NULL DEFAULT '',
    "disclosureText" TEXT NOT NULL DEFAULT '#ad',
    "complianceSnapshot" JSONB,
    "humanMeaningVerified" BOOLEAN NOT NULL DEFAULT false,
    "complianceApprovedAt" DATETIME,
    "activeEditSeconds" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ClipProject_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "ClipCandidate" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "ClipProject_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "ClippingSource" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ClipProject_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "ClippingCampaign" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "ClipProject_targetChannelId_fkey" FOREIGN KEY ("targetChannelId") REFERENCES "Channel" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ClipSubmission" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "clipProjectId" TEXT NOT NULL,
    "campaignId" TEXT,
    "exportRevision" INTEGER NOT NULL,
    "platform" TEXT NOT NULL,
    "accountHandle" TEXT NOT NULL DEFAULT '',
    "draftSubmittedAt" DATETIME,
    "draftApprovedAt" DATETIME,
    "postUrl" TEXT NOT NULL DEFAULT '',
    "postedAt" DATETIME,
    "submitDeadlineAt" DATETIME,
    "campaignSubmitUrl" TEXT NOT NULL DEFAULT '',
    "submittedAt" DATETIME,
    "approvalStatus" TEXT NOT NULL DEFAULT 'READY_TO_POST',
    "rejectionReason" TEXT NOT NULL DEFAULT '',
    "organicViews" BIGINT NOT NULL DEFAULT 0,
    "eligibleViews" BIGINT NOT NULL DEFAULT 0,
    "likes" BIGINT NOT NULL DEFAULT 0,
    "comments" BIGINT NOT NULL DEFAULT 0,
    "shares" BIGINT NOT NULL DEFAULT 0,
    "avgWatchSeconds" REAL,
    "estimatedGrossCents" INTEGER NOT NULL DEFAULT 0,
    "estimatedFeeCents" INTEGER NOT NULL DEFAULT 0,
    "settledPayoutCents" INTEGER NOT NULL DEFAULT 0,
    "settledFeeCents" INTEGER NOT NULL DEFAULT 0,
    "settledAt" DATETIME,
    "payoutReference" TEXT NOT NULL DEFAULT '',
    "youtubeConnectionId" TEXT,
    "youtubeVideoId" TEXT,
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ClipSubmission_clipProjectId_fkey" FOREIGN KEY ("clipProjectId") REFERENCES "ClipProject" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ClipSubmission_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "ClippingCampaign" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ClipJob" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "type" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "inputHash" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "priority" INTEGER NOT NULL DEFAULT 50,
    "status" TEXT NOT NULL DEFAULT 'QUEUED',
    "workerId" TEXT,
    "leaseId" TEXT,
    "leaseUntil" DATETIME,
    "nextEligibleAt" DATETIME,
    "progressPct" INTEGER NOT NULL DEFAULT 0,
    "stageLabel" TEXT NOT NULL DEFAULT '',
    "attempt" INTEGER NOT NULL DEFAULT 0,
    "maxAttempts" INTEGER NOT NULL DEFAULT 3,
    "result" JSONB,
    "errorSanitized" TEXT,
    "logPath" TEXT NOT NULL DEFAULT '',
    "startedAt" DATETIME,
    "finishedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Settings" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "workspacePath" TEXT NOT NULL DEFAULT '',
    "timeZone" TEXT NOT NULL DEFAULT 'Asia/Manila',
    "clippingMediaRoot" TEXT NOT NULL DEFAULT '',
    "defaultLlmProvider" TEXT NOT NULL DEFAULT 'gemini',
    "defaultLlmModel" TEXT NOT NULL DEFAULT 'gemini-2.5-flash'
);
INSERT INTO "new_Settings" ("id", "timeZone", "workspacePath") SELECT "id", "timeZone", "workspacePath" FROM "Settings";
DROP TABLE "Settings";
ALTER TABLE "new_Settings" RENAME TO "Settings";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "ClippingCampaign_status_expiresAt_idx" ON "ClippingCampaign"("status", "expiresAt");

-- CreateIndex
CREATE INDEX "ClippingSource_createdAt_idx" ON "ClippingSource"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ClippingSource_fileSha256_defaultCampaignId_key" ON "ClippingSource"("fileSha256", "defaultCampaignId");

-- CreateIndex
CREATE UNIQUE INDEX "ClippingTranscript_sourceId_version_key" ON "ClippingTranscript"("sourceId", "version");

-- CreateIndex
CREATE INDEX "ClipCandidate_sourceId_status_rankOrder_idx" ON "ClipCandidate"("sourceId", "status", "rankOrder");

-- CreateIndex
CREATE INDEX "ClipCandidate_campaignId_scoreOverall_idx" ON "ClipCandidate"("campaignId", "scoreOverall");

-- CreateIndex
CREATE UNIQUE INDEX "ClipProject_candidateId_key" ON "ClipProject"("candidateId");

-- CreateIndex
CREATE INDEX "ClipProject_status_updatedAt_idx" ON "ClipProject"("status", "updatedAt");

-- CreateIndex
CREATE INDEX "ClipProject_campaignId_idx" ON "ClipProject"("campaignId");

-- CreateIndex
CREATE INDEX "ClipSubmission_approvalStatus_submitDeadlineAt_idx" ON "ClipSubmission"("approvalStatus", "submitDeadlineAt");

-- CreateIndex
CREATE INDEX "ClipSubmission_campaignId_approvalStatus_idx" ON "ClipSubmission"("campaignId", "approvalStatus");

-- CreateIndex
CREATE UNIQUE INDEX "ClipJob_idempotencyKey_key" ON "ClipJob"("idempotencyKey");

-- CreateIndex
CREATE INDEX "ClipJob_status_priority_createdAt_idx" ON "ClipJob"("status", "priority", "createdAt");

-- CreateIndex
CREATE INDEX "ClipJob_status_leaseUntil_idx" ON "ClipJob"("status", "leaseUntil");

-- CreateIndex
CREATE INDEX "ClipJob_entityType_entityId_idx" ON "ClipJob"("entityType", "entityId");

