ALTER TABLE "ClippingTranscript" ADD COLUMN "wordsSha256" TEXT;
ALTER TABLE "ClipProject" ADD COLUMN "meaningReviewSha256" TEXT;

UPDATE "ClipProject"
SET "humanMeaningVerified" = false, "complianceApprovedAt" = NULL, "complianceSnapshot" = NULL,
    "revision" = "revision" + 1,
    "status" = CASE WHEN "status" = 'EXPORT_QUEUED' THEN 'DRAFT' ELSE "status" END
WHERE "humanMeaningVerified" = true OR "complianceApprovedAt" IS NOT NULL OR "status" = 'EXPORT_QUEUED';

UPDATE "ClipJob"
SET "status" = 'CANCELLED', "stageLabel" = 'Review and queue a new export',
    "finishedAt" = CURRENT_TIMESTAMP, "leaseId" = NULL, "leaseUntil" = NULL
WHERE "type" = 'RENDER_FINAL' AND "status" IN ('QUEUED', 'CLAIMED', 'RUNNING');
