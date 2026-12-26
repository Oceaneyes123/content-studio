CREATE TABLE "EpisodeSceneMap" (
  "id" TEXT NOT NULL PRIMARY KEY, "productionId" TEXT NOT NULL, "connectionId" TEXT NOT NULL, "videoId" TEXT NOT NULL,
  "revision" TEXT NOT NULL, "digest" TEXT NOT NULL, "durationSeconds" REAL NOT NULL, "publishedAt" DATETIME NOT NULL,
  "privacyStatus" TEXT NOT NULL, "manifest" JSONB NOT NULL, "confirmedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "EpisodeSceneMap_productionId_fkey" FOREIGN KEY ("productionId") REFERENCES "YouTubeProductionLink" ("productionId") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "EpisodeSceneMap_productionId_key" ON "EpisodeSceneMap"("productionId");
CREATE TABLE "EpisodeSceneNote" (
  "id" TEXT NOT NULL PRIMARY KEY, "mapId" TEXT NOT NULL, "shotId" TEXT NOT NULL, "elapsedRatio" REAL NOT NULL,
  "sourceStart" TEXT NOT NULL, "sourceEnd" TEXT NOT NULL, "body" TEXT NOT NULL, "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL, CONSTRAINT "EpisodeSceneNote_mapId_fkey" FOREIGN KEY ("mapId") REFERENCES "EpisodeSceneMap" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "EpisodeSceneNote_mapId_idx" ON "EpisodeSceneNote"("mapId");
