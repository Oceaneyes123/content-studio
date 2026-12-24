-- CreateTable
CREATE TABLE "AnalyticsReport" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "connectionId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "start" TEXT NOT NULL,
    "end" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "pendingDays" JSONB,
    "waitingFor" TEXT,
    "content" JSONB,
    "generatedAt" DATETIME,
    CONSTRAINT "AnalyticsReport_connectionId_fkey" FOREIGN KEY ("connectionId") REFERENCES "AnalyticsConnection" ("channelId") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "AnalyticsReport_connectionId_end_idx" ON "AnalyticsReport"("connectionId", "end");

-- CreateIndex
CREATE UNIQUE INDEX "AnalyticsReport_connectionId_type_start_end_key" ON "AnalyticsReport"("connectionId", "type", "start", "end");

