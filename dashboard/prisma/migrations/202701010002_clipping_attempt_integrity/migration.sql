ALTER TABLE "ClippingTranscript" ADD COLUMN "sourceFileSha256" TEXT;
ALTER TABLE "ClipProject" ADD COLUMN "framingSha256" TEXT;
ALTER TABLE "ClipProject" ADD COLUMN "previewSha256" TEXT;
ALTER TABLE "ClipProject" ADD COLUMN "previewSourceIdentity" TEXT;
ALTER TABLE "ClipProject" ADD COLUMN "exportSourceIdentity" TEXT;
ALTER TABLE "ClipProject" ADD COLUMN "previewRenderIdentity" TEXT;
ALTER TABLE "ClipProject" ADD COLUMN "exportRenderIdentity" TEXT;
ALTER TABLE "ClipJob" ADD COLUMN "activeKey" TEXT;
ALTER TABLE "ClipJob" ADD COLUMN "completedLeaseId" TEXT;
CREATE UNIQUE INDEX "ClipJob_activeKey_key" ON "ClipJob"("activeKey");

UPDATE "ClipJob"
SET "status" = 'CANCELLED', "stageLabel" = 'Re-queue using the updated worker',
    "finishedAt" = CURRENT_TIMESTAMP, "leaseId" = NULL, "leaseUntil" = NULL
WHERE "status" IN ('QUEUED', 'CLAIMED', 'RUNNING');

UPDATE "ClipProject"
SET "humanMeaningVerified" = false, "meaningReviewSha256" = NULL,
    "complianceApprovedAt" = NULL, "complianceSnapshot" = NULL, "revision" = "revision" + 1,
    "status" = CASE WHEN "status" IN ('PREVIEW_QUEUED', 'EXPORT_QUEUED') THEN 'DRAFT' ELSE "status" END
WHERE "humanMeaningVerified" = true OR "complianceApprovedAt" IS NOT NULL
   OR "status" IN ('PREVIEW_QUEUED', 'EXPORT_QUEUED');
