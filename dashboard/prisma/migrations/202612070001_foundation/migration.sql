-- CreateTable
CREATE TABLE "Channel" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "logoUrl" TEXT NOT NULL DEFAULT '',
    "url" TEXT NOT NULL DEFAULT '',
    "description" TEXT NOT NULL DEFAULT '',
    "mission" TEXT NOT NULL DEFAULT '',
    "niche" TEXT NOT NULL DEFAULT '',
    "audience" TEXT NOT NULL DEFAULT '',
    "countries" TEXT NOT NULL DEFAULT '',
    "language" TEXT NOT NULL DEFAULT '',
    "tone" TEXT NOT NULL DEFAULT '',
    "writingGuidelines" TEXT NOT NULL DEFAULT '',
    "pillars" TEXT NOT NULL DEFAULT '',
    "avoidTopics" TEXT NOT NULL DEFAULT '',
    "references" TEXT NOT NULL DEFAULT '',
    "frequency" TEXT NOT NULL DEFAULT '',
    "durationSeconds" INTEGER,
    "targetWpm" INTEGER,
    "writingSkills" TEXT NOT NULL DEFAULT '',
    "reviewSkills" TEXT NOT NULL DEFAULT '',
    "voiceProfiles" TEXT NOT NULL DEFAULT '',
    "defaultEngineId" TEXT,
    "workflowId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Channel_defaultEngineId_fkey" FOREIGN KEY ("defaultEngineId") REFERENCES "AnimationEngine" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Channel_workflowId_fkey" FOREIGN KEY ("workflowId") REFERENCES "Workflow" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PlatformAccount" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "platform" TEXT NOT NULL,
    "channelId" TEXT NOT NULL,
    CONSTRAINT "PlatformAccount_channelId_fkey" FOREIGN KEY ("channelId") REFERENCES "Channel" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ContentFormat" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "Idea" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "sourceUrl" TEXT NOT NULL DEFAULT '',
    "notes" TEXT NOT NULL DEFAULT '',
    "channelId" TEXT,
    "platform" TEXT NOT NULL DEFAULT '',
    "formatId" TEXT,
    "category" TEXT NOT NULL DEFAULT '',
    "tags" TEXT NOT NULL DEFAULT '',
    "priority" TEXT NOT NULL DEFAULT 'NORMAL',
    "audience" TEXT NOT NULL DEFAULT '',
    "researchStatus" TEXT NOT NULL DEFAULT 'UNREVIEWED',
    "archivedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Idea_channelId_fkey" FOREIGN KEY ("channelId") REFERENCES "Channel" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Idea_formatId_fkey" FOREIGN KEY ("formatId") REFERENCES "ContentFormat" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AnimationEngine" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "repositoryPath" TEXT NOT NULL,
    "gitUrl" TEXT NOT NULL DEFAULT '',
    "platforms" TEXT NOT NULL DEFAULT '',
    "aspectRatios" TEXT NOT NULL DEFAULT '',
    "resolutions" TEXT NOT NULL DEFAULT '',
    "styles" TEXT NOT NULL DEFAULT '',
    "schemaVersions" TEXT NOT NULL DEFAULT '',
    "storyboardSkill" TEXT NOT NULL DEFAULT '',
    "agentConfig" TEXT NOT NULL DEFAULT '',
    "workingDirectory" TEXT NOT NULL DEFAULT '',
    "inputDirectory" TEXT NOT NULL DEFAULT '',
    "outputDirectory" TEXT NOT NULL DEFAULT '',
    "commands" TEXT NOT NULL DEFAULT '',
    "environment" TEXT NOT NULL DEFAULT '',
    "capabilities" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Workflow" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "WorkflowStage" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "key" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "workflowId" TEXT NOT NULL,
    CONSTRAINT "WorkflowStage_workflowId_fkey" FOREIGN KEY ("workflowId") REFERENCES "Workflow" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Production" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "channelId" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "formatId" TEXT NOT NULL,
    "engineId" TEXT,
    "ideaId" TEXT,
    "priority" TEXT NOT NULL DEFAULT 'NORMAL',
    "nextAction" TEXT NOT NULL DEFAULT '',
    "blockers" TEXT NOT NULL DEFAULT '',
    "publishAt" DATETIME,
    "publishedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Production_channelId_fkey" FOREIGN KEY ("channelId") REFERENCES "Channel" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Production_formatId_fkey" FOREIGN KEY ("formatId") REFERENCES "ContentFormat" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Production_engineId_fkey" FOREIGN KEY ("engineId") REFERENCES "AnimationEngine" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Production_ideaId_fkey" FOREIGN KEY ("ideaId") REFERENCES "Idea" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ProductionBrief" (
    "productionId" TEXT NOT NULL PRIMARY KEY,
    "topic" TEXT NOT NULL DEFAULT '',
    "angle" TEXT NOT NULL DEFAULT '',
    "audience" TEXT NOT NULL DEFAULT '',
    "payoff" TEXT NOT NULL DEFAULT '',
    "mainMessage" TEXT NOT NULL DEFAULT '',
    "durationSeconds" INTEGER,
    "constraints" TEXT NOT NULL DEFAULT '',
    "references" TEXT NOT NULL DEFAULT '',
    "skills" TEXT NOT NULL DEFAULT '',
    "researchNotes" TEXT NOT NULL DEFAULT '',
    CONSTRAINT "ProductionBrief_productionId_fkey" FOREIGN KEY ("productionId") REFERENCES "Production" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ResearchSource" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "productionId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "url" TEXT NOT NULL DEFAULT '',
    "evidence" TEXT NOT NULL DEFAULT '',
    "claim" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'UNREVIEWED',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ResearchSource_productionId_fkey" FOREIGN KEY ("productionId") REFERENCES "Production" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "StageRun" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "productionId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "state" TEXT NOT NULL DEFAULT 'NOT_STARTED',
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "StageRun_productionId_fkey" FOREIGN KEY ("productionId") REFERENCES "Production" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ActivityLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "entity" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Settings" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "workspacePath" TEXT NOT NULL DEFAULT '',
    "timeZone" TEXT NOT NULL DEFAULT 'Asia/Manila'
);

-- CreateTable
CREATE TABLE "_ChannelFormats" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,
    CONSTRAINT "_ChannelFormats_A_fkey" FOREIGN KEY ("A") REFERENCES "Channel" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "_ChannelFormats_B_fkey" FOREIGN KEY ("B") REFERENCES "ContentFormat" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "_CompatibleEngines" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,
    CONSTRAINT "_CompatibleEngines_A_fkey" FOREIGN KEY ("A") REFERENCES "AnimationEngine" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "_CompatibleEngines_B_fkey" FOREIGN KEY ("B") REFERENCES "Channel" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "Channel_name_key" ON "Channel"("name");

-- CreateIndex
CREATE UNIQUE INDEX "PlatformAccount_channelId_platform_key" ON "PlatformAccount"("channelId", "platform");

-- CreateIndex
CREATE UNIQUE INDEX "ContentFormat_name_key" ON "ContentFormat"("name");

-- CreateIndex
CREATE INDEX "Idea_archivedAt_updatedAt_idx" ON "Idea"("archivedAt", "updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "AnimationEngine_name_key" ON "AnimationEngine"("name");

-- CreateIndex
CREATE UNIQUE INDEX "WorkflowStage_workflowId_position_key" ON "WorkflowStage"("workflowId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "WorkflowStage_workflowId_key_key" ON "WorkflowStage"("workflowId", "key");

-- CreateIndex
CREATE UNIQUE INDEX "Production_ideaId_key" ON "Production"("ideaId");

-- CreateIndex
CREATE INDEX "Production_channelId_updatedAt_idx" ON "Production"("channelId", "updatedAt");

-- CreateIndex
CREATE INDEX "Production_publishAt_idx" ON "Production"("publishAt");

-- CreateIndex
CREATE INDEX "ResearchSource_productionId_idx" ON "ResearchSource"("productionId");

-- CreateIndex
CREATE UNIQUE INDEX "StageRun_productionId_key_key" ON "StageRun"("productionId", "key");

-- CreateIndex
CREATE UNIQUE INDEX "StageRun_productionId_position_key" ON "StageRun"("productionId", "position");

-- CreateIndex
CREATE INDEX "ActivityLog_createdAt_idx" ON "ActivityLog"("createdAt");

-- CreateIndex
CREATE INDEX "ActivityLog_entity_entityId_createdAt_idx" ON "ActivityLog"("entity", "entityId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "_ChannelFormats_AB_unique" ON "_ChannelFormats"("A", "B");

-- CreateIndex
CREATE INDEX "_ChannelFormats_B_index" ON "_ChannelFormats"("B");

-- CreateIndex
CREATE UNIQUE INDEX "_CompatibleEngines_AB_unique" ON "_CompatibleEngines"("A", "B");

-- CreateIndex
CREATE INDEX "_CompatibleEngines_B_index" ON "_CompatibleEngines"("B");

INSERT INTO "ContentFormat" ("id", "name") VALUES ('short', 'Short-form'), ('long', 'Long-form'), ('reel', 'Reel'), ('live', 'Livestream'), ('other', 'Other');
