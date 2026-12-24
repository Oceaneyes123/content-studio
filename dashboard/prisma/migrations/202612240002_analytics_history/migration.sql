-- AlterTable
ALTER TABLE "YouTubeVideo" ADD COLUMN "contentType" TEXT;

-- CreateTable
CREATE TABLE "VideoDailyMetric" (
    "connectionId" TEXT NOT NULL,
    "videoId" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "views" BIGINT NOT NULL,
    "estimatedMinutes" REAL NOT NULL,
    "averagePercentage" REAL NOT NULL,
    "subscribersGained" BIGINT NOT NULL,

    PRIMARY KEY ("connectionId", "videoId", "day", "contentType"),
    CONSTRAINT "VideoDailyMetric_connectionId_videoId_fkey" FOREIGN KEY ("connectionId", "videoId") REFERENCES "YouTubeVideo" ("connectionId", "videoId") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AnalyticsDayCoverage" (
    "connectionId" TEXT NOT NULL,
    "day" TEXT NOT NULL,

    PRIMARY KEY ("connectionId", "day"),
    CONSTRAINT "AnalyticsDayCoverage_connectionId_fkey" FOREIGN KEY ("connectionId") REFERENCES "AnalyticsConnection" ("channelId") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AnalyticsPeriod" (
    "connectionId" TEXT NOT NULL,
    "start" TEXT NOT NULL,
    "end" TEXT NOT NULL,
    "contentFilter" TEXT NOT NULL,
    "updatedAt" DATETIME NOT NULL,
    "channel" JSONB,
    "episodes" JSONB,
    "traffic" JSONB,

    PRIMARY KEY ("connectionId", "start", "end", "contentFilter"),
    CONSTRAINT "AnalyticsPeriod_connectionId_fkey" FOREIGN KEY ("connectionId") REFERENCES "AnalyticsConnection" ("channelId") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AnalyticsSyncRun" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "connectionId" TEXT NOT NULL,
    "trigger" TEXT NOT NULL,
    "requestedStart" TEXT NOT NULL,
    "requestedEnd" TEXT NOT NULL,
    "contentFilter" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'RUNNING',
    "coveredDays" INTEGER NOT NULL DEFAULT 0,
    "error" TEXT,
    "startedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" DATETIME,
    CONSTRAINT "AnalyticsSyncRun_connectionId_fkey" FOREIGN KEY ("connectionId") REFERENCES "AnalyticsConnection" ("channelId") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ChannelDailyMetric" (
    "connectionId" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "contentFilter" TEXT NOT NULL DEFAULT 'ALL',
    "views" BIGINT NOT NULL,
    "estimatedMinutes" REAL NOT NULL,
    "averageViewSeconds" REAL NOT NULL,
    "subscribersGained" BIGINT NOT NULL,
    "subscribersLost" BIGINT NOT NULL,

    PRIMARY KEY ("connectionId", "day", "contentFilter"),
    CONSTRAINT "ChannelDailyMetric_connectionId_fkey" FOREIGN KEY ("connectionId") REFERENCES "AnalyticsConnection" ("channelId") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_ChannelDailyMetric" ("averageViewSeconds", "connectionId", "day", "estimatedMinutes", "subscribersGained", "subscribersLost", "views") SELECT "averageViewSeconds", "connectionId", "day", "estimatedMinutes", "subscribersGained", "subscribersLost", "views" FROM "ChannelDailyMetric";
DROP TABLE "ChannelDailyMetric";
ALTER TABLE "new_ChannelDailyMetric" RENAME TO "ChannelDailyMetric";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "VideoDailyMetric_connectionId_day_idx" ON "VideoDailyMetric"("connectionId", "day");

-- CreateIndex
CREATE INDEX "AnalyticsSyncRun_connectionId_startedAt_idx" ON "AnalyticsSyncRun"("connectionId", "startedAt");

