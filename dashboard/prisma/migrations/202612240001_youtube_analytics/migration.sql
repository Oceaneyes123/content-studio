CREATE TABLE "AnalyticsConnection" (
    "channelId" TEXT NOT NULL PRIMARY KEY,
    "youtubeChannelId" TEXT NOT NULL,
    "credentialRef" TEXT NOT NULL,
    "state" TEXT NOT NULL DEFAULT 'ACTIVE',
    "title" TEXT,
    "thumbnailUrl" TEXT,
    "verifiedAt" DATETIME,
    "lastSuccessfulSync" DATETIME,
    "reportStart" TEXT,
    "reportEnd" TEXT,
    CONSTRAINT "AnalyticsConnection_channelId_fkey" FOREIGN KEY ("channelId") REFERENCES "Channel" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "AnalyticsConnection_youtubeChannelId_key" ON "AnalyticsConnection"("youtubeChannelId");
CREATE UNIQUE INDEX "AnalyticsConnection_credentialRef_key" ON "AnalyticsConnection"("credentialRef");

CREATE TABLE "YouTubeVideo" (
    "connectionId" TEXT NOT NULL,
    "videoId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "publishedAt" DATETIME NOT NULL,
    PRIMARY KEY ("connectionId", "videoId"),
    CONSTRAINT "YouTubeVideo_connectionId_fkey" FOREIGN KEY ("connectionId") REFERENCES "AnalyticsConnection" ("channelId") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "ChannelDailyMetric" (
    "connectionId" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "views" BIGINT NOT NULL,
    "estimatedMinutes" REAL NOT NULL,
    "averageViewSeconds" REAL NOT NULL,
    "subscribersGained" BIGINT NOT NULL,
    "subscribersLost" BIGINT NOT NULL,
    PRIMARY KEY ("connectionId", "day"),
    CONSTRAINT "ChannelDailyMetric_connectionId_fkey" FOREIGN KEY ("connectionId") REFERENCES "AnalyticsConnection" ("channelId") ON DELETE CASCADE ON UPDATE CASCADE
);
