-- AlterTable
ALTER TABLE "AnalyticsConnection" ADD COLUMN "quotaPausedUntil" DATETIME;
ALTER TABLE "AnalyticsConnection" ADD COLUMN "syncLeaseId" TEXT;
ALTER TABLE "AnalyticsConnection" ADD COLUMN "syncLeaseUntil" DATETIME;

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_AnalyticsDayCoverage" (
    "connectionId" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "channelChecked" BOOLEAN NOT NULL DEFAULT true,
    "videoChecked" BOOLEAN NOT NULL DEFAULT true,

    PRIMARY KEY ("connectionId", "day"),
    CONSTRAINT "AnalyticsDayCoverage_connectionId_fkey" FOREIGN KEY ("connectionId") REFERENCES "AnalyticsConnection" ("channelId") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_AnalyticsDayCoverage" ("connectionId", "day") SELECT "connectionId", "day" FROM "AnalyticsDayCoverage";
DROP TABLE "AnalyticsDayCoverage";
ALTER TABLE "new_AnalyticsDayCoverage" RENAME TO "AnalyticsDayCoverage";
CREATE TABLE "new_AnalyticsSyncRun" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "connectionId" TEXT NOT NULL,
    "trigger" TEXT NOT NULL,
    "requestedStart" TEXT NOT NULL,
    "requestedEnd" TEXT NOT NULL,
    "contentFilter" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'RUNNING',
    "coveredDays" INTEGER NOT NULL DEFAULT 0,
    "channelDays" INTEGER NOT NULL DEFAULT 0,
    "videoDays" INTEGER NOT NULL DEFAULT 0,
    "channelPeriods" INTEGER NOT NULL DEFAULT 0,
    "videoPeriods" INTEGER NOT NULL DEFAULT 0,
    "trafficPeriods" INTEGER NOT NULL DEFAULT 0,
    "error" TEXT,
    "startedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" DATETIME,
    CONSTRAINT "AnalyticsSyncRun_connectionId_fkey" FOREIGN KEY ("connectionId") REFERENCES "AnalyticsConnection" ("channelId") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_AnalyticsSyncRun" ("connectionId", "contentFilter", "coveredDays", "error", "finishedAt", "id", "requestedEnd", "requestedStart", "startedAt", "status", "trigger") SELECT "connectionId", "contentFilter", "coveredDays", "error", "finishedAt", "id", "requestedEnd", "requestedStart", "startedAt", "status", "trigger" FROM "AnalyticsSyncRun";
DROP TABLE "AnalyticsSyncRun";
ALTER TABLE "new_AnalyticsSyncRun" RENAME TO "AnalyticsSyncRun";
CREATE INDEX "AnalyticsSyncRun_connectionId_startedAt_idx" ON "AnalyticsSyncRun"("connectionId", "startedAt");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

