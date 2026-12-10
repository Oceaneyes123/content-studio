import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaClient } from "../src/generated/prisma/client";
import { changeStage, createProduction } from "../src/server/commands";
import type { StageState } from "../src/domain/workflow";

const dir = mkdtempSync(join(tmpdir(), "studio-db-"));
const database = join(dir, "studio.sqlite");
const client = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: "file:" + database.replaceAll("\\", "/") }) });

beforeAll(async () => {
  writeFileSync(database, "", { flag: "wx" });
  execFileSync(process.execPath, [resolve("node_modules/prisma/build/index.js"), "migrate", "deploy"], {
    env: { ...process.env, CONTENT_STUDIO_DB: database, PRISMA_HIDE_UPDATE_MESSAGE: "1" }, stdio: "pipe",
  });
  await client.channel.create({ data: {
    id: "channel", name: "Test channel", color: "#aabbcc", accounts: { create: { platform: "YouTube" } },
    workflow: { create: {
      id: "compact", name: "Compact", stages: { create: ["IDEA", "BRIEF", "READY_TO_PUBLISH", "PUBLISHED"].map((key, position) => ({ key, position })) },
    } },
  } });
});
afterAll(async () => {
  await client.$disconnect();
  rmSync(dir, { recursive: true });
});

const input = {
  title: "Test production", channelId: "channel", platform: "YouTube" as const, formatId: "short",
  engineId: "", priority: "NORMAL" as const, nextAction: "", blockers: "", publishAt: "",
};

describe("SQLite production commands", () => {
  it("converts an idea atomically and blocks duplicate conversion", async () => {
    const idea = await client.idea.create({ data: { title: "An idea", description: "A brief topic", sourceUrl: "https://example.com" } });
    const production = await client.$transaction((tx) => createProduction(tx, input, idea.id));
    const stored = await client.production.findUniqueOrThrow({ where: { id: production.id }, include: { brief: true, stages: { orderBy: { position: "asc" } } } });
    expect(stored.brief?.topic).toBe("A brief topic");
    expect(stored.stages.map(({ key }) => key)).toEqual(["IDEA", "BRIEF", "READY_TO_PUBLISH", "PUBLISHED"]);
    expect(await client.activityLog.count({ where: { entityId: { in: [idea.id, production.id] } } })).toBe(2);
    await expect(client.$transaction((tx) => createProduction(tx, input, idea.id))).rejects.toThrow(/active idea/);
    expect(await client.production.count({ where: { ideaId: idea.id } })).toBe(1);
  });

  it("tracks publication and invalidates it when an earlier stage reopens", async () => {
    const record = await client.$transaction((tx) => createProduction(tx, input));
    const runs = await client.stageRun.findMany({ where: { productionId: record.id }, orderBy: { position: "asc" } });
    const update = (index: number, state: StageState) => client.$transaction((tx) => changeStage(tx, record.id, runs[index].id, state));
    await expect(update(3, "COMPLETED")).rejects.toThrow(/preceding/);
    for (const index of [1, 2, 3]) await update(index, "COMPLETED");
    expect((await client.production.findUniqueOrThrow({ where: { id: record.id } })).publishedAt).toBeInstanceOf(Date);
    await update(1, "REVISION_REQUESTED");
    expect((await client.production.findUniqueOrThrow({ where: { id: record.id } })).publishedAt).toBeNull();
    expect(await client.stageRun.count({ where: { productionId: record.id, state: "OUTDATED" } })).toBe(2);
  });
});
