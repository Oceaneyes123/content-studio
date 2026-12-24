-- AlterTable
ALTER TABLE "YouTubeVideo" ADD COLUMN "durationSeconds" REAL;
ALTER TABLE "YouTubeVideo" ADD COLUMN "privacyStatus" TEXT;

-- CreateTable
CREATE TABLE "YouTubeProductionLink" (
    "productionId" TEXT NOT NULL PRIMARY KEY,
    "connectionId" TEXT NOT NULL,
    "videoId" TEXT NOT NULL,
    CONSTRAINT "YouTubeProductionLink_productionId_fkey" FOREIGN KEY ("productionId") REFERENCES "Production" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "YouTubeProductionLink_connectionId_videoId_fkey" FOREIGN KEY ("connectionId", "videoId") REFERENCES "YouTubeVideo" ("connectionId", "videoId") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ProductionEpisode" (
    "productionId" TEXT NOT NULL PRIMARY KEY,
    "channelId" TEXT NOT NULL,
    "story" TEXT NOT NULL,
    "storyKey" TEXT NOT NULL,
    "sequence" INTEGER NOT NULL,
    CONSTRAINT "ProductionEpisode_productionId_fkey" FOREIGN KEY ("productionId") REFERENCES "Production" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "YouTubeEpisodeAnalysis" (
    "connectionId" TEXT NOT NULL,
    "videoId" TEXT NOT NULL,
    "publication" JSONB,
    "retention" JSONB,

    PRIMARY KEY ("connectionId", "videoId"),
    CONSTRAINT "YouTubeEpisodeAnalysis_connectionId_videoId_fkey" FOREIGN KEY ("connectionId", "videoId") REFERENCES "YouTubeVideo" ("connectionId", "videoId") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "YouTubeProductionLink_connectionId_videoId_key" ON "YouTubeProductionLink"("connectionId", "videoId");

-- CreateIndex
CREATE UNIQUE INDEX "ProductionEpisode_channelId_storyKey_sequence_key" ON "ProductionEpisode"("channelId", "storyKey", "sequence");
