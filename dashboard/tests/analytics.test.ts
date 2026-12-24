import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import { PrismaClient } from "../src/generated/prisma/client";
import { analyticsService, unwrittenStories } from "../src/server/analytics/service";
import { nextPacificMidnight, periodDays, periodFor, periodInput, previousPeriod, reportingYesterday } from "../src/server/analytics/period";
import { dueReports, reportComparison } from "../src/server/analytics/report-calendar";
import { analyticsReportFixture } from "./google-report-fixture.mjs";
import type { GoogleConfig } from "../src/server/analytics/google";
import { durationSeconds } from "../src/server/analytics/google";
import { publicationWindows, timedSamples, watchLink } from "../src/server/analytics/episodes";
import { reviewCheckpoints } from "../src/server/analytics/episode-review";
import type { AnalyticsVault } from "../src/server/analytics/vault";

const folder = mkdtempSync(join(tmpdir(), "studio-analytics-"));
const database = join(folder, "test.sqlite");
const db = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: "file:" + database.replaceAll("\\", "/") }) });
const secrets = new Map<string, string>();
const vault: AnalyticsVault = {
  async store(ref, value) { secrets.set(ref, value); },
  async read(ref) { return secrets.get(ref) ?? null; },
  async remove(ref) { secrets.delete(ref); },
  stage: vi.fn(), pending: vi.fn(), discard: vi.fn(), clearExpiredPending: vi.fn(),
};
const config: GoogleConfig = {
  clientId: "test.apps.googleusercontent.com", clientSecret: "secret",
  redirectUri: "http://127.0.0.1:3000/analytics/callback", expectedChannelId: "UC" + "A".repeat(22),
};
const service = analyticsService(db, vault);
const pending = () => ({
  channel: { youtubeChannelId: config.expectedChannelId, uploads: "uploads", title: "Unwritten Stories", thumbnailUrl: null },
  refreshToken: "refresh", priorRef: null, expiresAt: Date.now() + 60_000,
});
const range = { start: "2025-01-01", end: "2025-01-03" };
const selection = { ...range, days: "custom" };
const now = new Date("2025-01-04T16:00:00Z");
const sync = () => service.sync(config, selection, now);
const mock = (options: {
  reportFailure?: boolean; expired?: boolean; revokeFailure?: boolean; interruptOlder?: boolean;
  beforeToken?: () => Promise<void>; reportedDays?: string[]; transientFailures?: { remaining: number }; revisedViews?: number;
} = {}) =>
  vi.stubGlobal("fetch", vi.fn(async (input: string, init: RequestInit) => {
    const url = new URL(input);
    if (url.pathname === "/token") {
      await options.beforeToken?.();
      expect(new URLSearchParams(init.body as URLSearchParams).get("refresh_token")).toBe("refresh");
      return options.expired ? Response.json({ error: "invalid_grant" }, { status: 400 }) : Response.json({ access_token: "access" });
    }
    if (url.pathname === "/revoke") {
      expect(new URLSearchParams(init.body as URLSearchParams).get("token")).toBe("refresh");
      return new Response(null, { status: options.revokeFailure ? 503 : 200 });
    }
    expect(new Headers(init.headers).get("Authorization")).toBe("Bearer access");
    if (url.pathname.endsWith("/channels")) {
      expect(url.searchParams.get("mine")).toBe("true");
      return Response.json({ items: [{
        id: config.expectedChannelId, snippet: { title: "Unwritten Stories" },
        contentDetails: { relatedPlaylists: { uploads: "uploads" } },
      }] });
    }
    if (url.pathname.endsWith("/playlistItems")) {
      return Response.json(url.searchParams.get("pageToken") ? {
        items: [{ contentDetails: { videoId: "second" } }],
      } : {
        nextPageToken: "next", items: [{ contentDetails: { videoId: "first" } }],
      });
    }
    if (url.pathname.endsWith("/videos")) {
      const id = url.searchParams.get("id");
      return Response.json({ items: [{
        id, snippet: { title: id, channelId: config.expectedChannelId, publishedAt: "2025-01-01T00:00:00Z" },
      }] });
    }
    if (url.pathname === "/v2/reports") {
      expect(url.searchParams.get("ids")).toBe("channel==MINE");
      if (options.interruptOlder && url.searchParams.get("dimensions") === "day" && url.searchParams.get("endDate") === "2024-10-11") {
        return new Response(null, { status: 503 });
      }
      if (options.reportFailure) return Response.json({ error: { errors: [{ reason: "quotaExceeded" }] } }, { status: 403 });
      if (options.transientFailures?.remaining && url.searchParams.get("dimensions") === "day") {
        options.transientFailures.remaining--;
        return new Response(null, { status: 503 });
      }
      return analyticsReportFixture(url, options.reportedDays ?? [range.start, range.end],
        options.revisedViews === undefined ? {} : { views: options.revisedViews });
    }
    throw new Error("Unexpected Google API request");
  }));

beforeAll(async () => {
  writeFileSync(database, "", { flag: "wx" });
  execFileSync(process.execPath, [resolve("node_modules/prisma/build/index.js"), "migrate", "deploy"], {
    env: { ...process.env, CONTENT_STUDIO_DB: database }, stdio: "pipe",
  });
  await db.channel.create({ data: { id: unwrittenStories, name: "Unwritten Stories", color: "#aabbcc" } });
});
afterEach(async () => {
  vi.unstubAllGlobals();
  await db.analyticsConnection.deleteMany();
  secrets.clear();
});
afterAll(async () => {
  await db.$disconnect();
  rmSync(folder, { recursive: true });
});

it("uses completed Pacific dates across DST and validates custom input", () => {
  expect(reportingYesterday(new Date("2025-03-10T06:59:59Z"))).toBe("2025-03-08");
  expect(reportingYesterday(new Date("2025-03-10T07:00:00Z"))).toBe("2025-03-09");
  expect(nextPacificMidnight(new Date("2025-03-08T20:00:00Z")).toISOString()).toBe("2025-03-09T08:00:00.000Z");
  expect(nextPacificMidnight(new Date("2025-11-01T20:00:00Z")).toISOString()).toBe("2025-11-02T07:00:00.000Z");
  expect(() => periodInput({ days: "custom", start: "2024-01-01", end: "2025-01-01" }, "2025-03-10")).toThrow();
  expect(() => periodInput({ days: "custom", start: "2025-02-29", end: "2025-03-01" }, "2025-03-10")).toThrow();
  expect(periodFor(periodInput(selection, "2025-01-04"), "2025-01-02")).toEqual({ start: range.start, end: "2025-01-02" });
  expect(previousPeriod(range)).toEqual({ start: "2024-12-29", end: "2024-12-31" });
});

it("anchors publication cohorts to Pacific dates and maps the nearest 30-second point to playback", () => {
  const windows = publicationWindows(new Date("2025-03-09T06:59:00Z"));
  expect(windows).toEqual([
    { age: 0, start: "2025-03-08", end: "2025-03-08" },
    { age: 7, start: "2025-03-09", end: "2025-03-15" },
    { age: 28, start: "2025-03-09", end: "2025-04-05" },
  ]);
  expect(durationSeconds("PT1H2M3.5S")).toBe(3723.5);
  expect(durationSeconds("PT0S")).toBeNull();
  const samples = [{ elapsedRatio: 0.2, watchRatio: 1.2 }, { elapsedRatio: 0.25, watchRatio: 0.8 }];
  expect(timedSamples(samples, 120).opening).toMatchObject({ seconds: 30, watchRatio: 0.8 });
  expect(timedSamples(samples, 22).opening).toBeNull();
  expect(timedSamples([], 120).opening).toBeNull();
  expect(new URL(watchLink("episode0001", 30)).searchParams.get("t")).toBe("30s");
});

it("anchors review checkpoints to the original YouTube points and suppresses sparse evidence", () => {
  const samples = [
    { elapsedRatio: 0.24, watchRatio: 0.75 }, { elapsedRatio: 0.25, watchRatio: 0.72 }, { elapsedRatio: 0.26, watchRatio: 0.71 },
    { elapsedRatio: 0.49, watchRatio: 0.56 }, { elapsedRatio: 0.5, watchRatio: 0.55 }, { elapsedRatio: 0.51, watchRatio: 0.53 },
  ];
  const { points } = timedSamples(samples, 120);
  const prompts = reviewCheckpoints(points, 120);
  expect(prompts.map(({ id, point }) => [id, point.seconds, point.watchRatio])).toEqual([
    ["opening", 30, 0.72], ["midpoint", 60, 0.55],
  ]);
  expect(prompts[0].point).toBe(points[1]);
  expect(reviewCheckpoints(points.slice(0, 3), 120).map(({ id }) => id)).toEqual(["opening"]);
  expect(reviewCheckpoints(points.filter((_, index) => index % 2), 120)).toEqual([]);
  expect(reviewCheckpoints([...points].reverse(), 120)).toEqual([]);
  expect(reviewCheckpoints(timedSamples(samples, 60).points, 60).map(({ id }) => id)).toEqual(["opening"]);
  expect(reviewCheckpoints(timedSamples(samples, 29).points, 29)).toEqual([]);
});

it("uses the configured 8 AM cutoff across Monday, year and leap-month boundaries", () => {
  const beforeMonday = dueReports(new Date("2026-01-04T23:59:59Z"), "Asia/Manila", "2026-01-03");
  const afterMonday = dueReports(new Date("2026-01-05T00:00:00Z"), "Asia/Manila", "2026-01-03");
  expect(beforeMonday.WEEKLY).toEqual({ start: "2025-12-22", end: "2025-12-28" });
  expect(afterMonday.WEEKLY).toEqual({ start: "2025-12-29", end: "2026-01-04" });
  expect(afterMonday.DAILY).toEqual({ start: "2026-01-03", end: "2026-01-03" });
  const beforeYear = dueReports(new Date("2025-12-31T23:59:59Z"), "Asia/Manila", "2025-12-30");
  const afterYear = dueReports(new Date("2026-01-01T00:00:00Z"), "Asia/Manila", "2025-12-30");
  expect(beforeYear.MONTHLY).toEqual({ start: "2025-11-01", end: "2025-11-30" });
  expect(afterYear.MONTHLY).toEqual({ start: "2025-12-01", end: "2025-12-31" });
  const leapMonth = dueReports(new Date("2024-03-01T00:00:00Z"), "Asia/Manila", "2024-02-28").MONTHLY;
  expect(leapMonth).toEqual({ start: "2024-02-01", end: "2024-02-29" });
  expect(reportComparison("MONTHLY", leapMonth)).toEqual({ start: "2024-01-01", end: "2024-01-31" });
});

it("saves scheduled briefs after complete coverage, catches up missed periods and regenerates in place", async () => {
  await service.confirm(config, pending());
  const datesThrough = (end: string) => periodDays({ start: "2024-12-01", end });
  const scheduled = (date: string, reportId?: string) => service.sync(config, {}, new Date(date), "SCHEDULED", reportId);
  mock({ reportedDays: datesThrough("2025-02-01") });
  await scheduled("2025-02-03T01:00:00Z");
  const history = await db.analyticsReport.findMany();
  expect(history).toEqual(expect.arrayContaining([
    expect.objectContaining({ type: "DAILY", end: "2025-02-01", status: "SAVED", content: expect.objectContaining({ current: expect.objectContaining({ views: 87 }) }) }),
    expect.objectContaining({ type: "WEEKLY", end: "2025-02-02", status: "PENDING", pendingDays: ["2025-02-02"], generatedAt: null }),
    expect.objectContaining({ type: "MONTHLY", end: "2025-01-31", status: "SAVED", content: expect.objectContaining({
      previous: expect.objectContaining({ views: 87 }), audience: [{ ageGroup: "age25-34", gender: "female", viewerPercentage: 100 }],
    }) }),
  ]));
  const monthly = history.find(({ type }) => type === "MONTHLY")!;
  mock({ reportedDays: datesThrough("2025-02-17") });
  await scheduled("2025-02-18T18:00:00Z");
  expect((await db.analyticsReport.findMany({ where: { type: "WEEKLY", status: "SAVED" }, orderBy: { end: "asc" } })).map(({ end }) => end))
    .toEqual(["2025-02-02", "2025-02-09", "2025-02-16"]);
  expect(await db.analyticsReport.count({ where: { type: "DAILY", status: "SAVED" } })).toBe(17);
  const count = await db.analyticsReport.count();
  mock({ reportedDays: datesThrough("2025-02-17").filter((day) => day !== "2025-01-16"), revisedViews: 91 });
  await expect(scheduled("2025-02-18T18:00:00Z", monthly.id)).resolves.toBe("reportPending");
  expect(await db.analyticsReport.findUnique({ where: { id: monthly.id } })).toEqual(monthly);
  mock({ reportedDays: datesThrough("2025-02-17"), revisedViews: 92 });
  await expect(scheduled("2025-02-18T18:00:00Z", monthly.id)).resolves.toBe("reportRevised");
  expect(await db.analyticsReport.count()).toBe(count);

  const reopened = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: "file:" + database.replaceAll("\\", "/") }) });
  try {
    const saved = await reopened.analyticsReport.findUnique({ where: { id: monthly.id } });
    expect(saved).toMatchObject({ status: "SAVED", content: { current: { views: 92 } } });
    expect(saved!.generatedAt!.getTime()).toBeGreaterThan(monthly.generatedAt!.getTime());
  } finally {
    await reopened.$disconnect();
  }
});

it("rejects wrong identity, imports paginated uploads, preserves gaps and keeps the cache on a quota error", async () => {
  const wrong = pending();
  wrong.channel.youtubeChannelId = "UC" + "B".repeat(22);
  await expect(service.confirm(config, wrong)).rejects.toMatchObject({ notice: "wrongChannel" });
  expect(secrets.size).toBe(0);
  await service.confirm(config, pending());
  mock();
  await sync();
  await sync();
  await db.channel.update({ where: { id: unwrittenStories }, data: {
    name: "Edited channel", accounts: { deleteMany: {}, create: { platform: "YouTube" } },
  } });
  const saved = await service.snapshot();
  expect(saved?._count).toMatchObject({ videos: 2, historyCoverage: 365 });
  expect(await db.videoDailyMetric.count()).toBe(4);
  const report = await service.periodData(range, previousPeriod(range), "ALL");
  expect(report.daily.map(({ day }) => day)).toEqual([range.start, range.end]);
  expect(report.daily[0].averageViewSeconds).toBe(13.5);
  expect(report.current?.channel).toMatchObject({ averageViewSeconds: 29.3 });
  expect(report.prior?.channel).toMatchObject({ views: 87 });
  expect((await service.periodData(range, previousPeriod(range), "SHORTS")).current?.episodes).toMatchObject([{ videoId: "second" }]);
  expect((await service.periodData(range, previousPeriod(range), "VIDEO_ON_DEMAND")).current?.episodes).toMatchObject([{ videoId: "first" }]);
  mock({ reportFailure: true });
  await expect(sync()).rejects.toMatchObject({ notice: "quota" });
  expect(await service.periodData(range, previousPeriod(range), "ALL")).toEqual(report);
  expect((await service.snapshot())?.syncRuns[0]).toMatchObject({ status: "FAILED", error: "quota" });
  const pausedUntil = (await service.connection())?.quotaPausedUntil;
  expect(pausedUntil?.getTime()).toBeGreaterThan(Date.now());
  mock();
  await expect(service.sync(config, selection, now, "SCHEDULED")).rejects.toMatchObject({ notice: "quota" });
  expect(fetch).not.toHaveBeenCalled();
  await db.analyticsConnection.update({ where: { channelId: unwrittenStories }, data: { quotaPausedUntil: new Date(0) } });
  await expect(service.sync(config, selection, now, "SCHEDULED")).resolves.toBe("refreshed");
  expect(JSON.stringify(await db.activityLog.findMany())).not.toContain(config.expectedChannelId);
});

it("shares a recoverable lease across manual and scheduled collectors", async () => {
  await service.confirm(config, pending());
  const interrupted = await db.analyticsSyncRun.create({ data: {
    connectionId: unwrittenStories, trigger: "SCHEDULED", requestedStart: range.start, requestedEnd: range.end, contentFilter: "ALL",
  } });
  await db.analyticsConnection.update({ where: { channelId: unwrittenStories }, data: {
    syncLeaseId: "interrupted", syncLeaseUntil: new Date(0),
  } });
  let releaseToken!: () => void;
  let enterToken!: () => void;
  const release = new Promise<void>((resolve) => { releaseToken = resolve; });
  const entered = new Promise<void>((resolve) => { enterToken = resolve; });
  mock({ beforeToken: () => { enterToken(); return release; } });
  const collecting = sync();
  const workerDb = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: "file:" + database.replaceAll("\\", "/") }) });
  try {
    await entered;
    const scheduled = analyticsService(workerDb, vault);
    await expect(scheduled.sync(config, selection, now, "SCHEDULED")).rejects.toMatchObject({ notice: "syncBusy" });
    expect(await db.analyticsSyncRun.count()).toBe(2);
  } finally {
    releaseToken();
    await collecting;
    await workerDb.$disconnect();
  }
  expect(await db.analyticsSyncRun.findUnique({ where: { id: interrupted.id } })).toMatchObject({ status: "FAILED", error: "interrupted" });
  expect((await service.connection())?.syncLeaseId).toBeNull();
});

it("catches up after missed scheduled runs and retries transient report failures", async () => {
  await service.confirm(config, pending());
  mock();
  await sync();
  const transientFailures = { remaining: 1 };
  mock({ reportedDays: [range.start, range.end, "2025-01-04", "2025-01-11"], transientFailures });
  await expect(service.sync(config, {}, new Date("2025-01-12T16:00:00Z"), "SCHEDULED")).resolves.toBe("refreshed");
  expect(transientFailures.remaining).toBe(0);
  const stored = await service.snapshot();
  expect(stored?.syncRuns[0]).toMatchObject({
    trigger: "SCHEDULED", status: "COMPLETED", channelDays: 365, videoDays: 365, channelPeriods: 8, videoPeriods: 4, trafficPeriods: 4,
  });
  expect(await db.channelDailyMetric.findUnique({
    where: { connectionId_day_contentFilter: { connectionId: unwrittenStories, day: "2025-01-04", contentFilter: "ALL" } },
  })).toMatchObject({ views: 87n });
});

it("commits the newest 56 days before older batches and resumes after failure", async () => {
  await service.confirm(config, pending());
  mock({ interruptOlder: true });
  await expect(sync()).rejects.toMatchObject({ notice: "api" });
  expect((await service.snapshot())?.syncRuns[0]).toMatchObject({ status: "FAILED", coveredDays: 84 });
  const savedDates = await db.analyticsDayCoverage.count();
  expect(savedDates).toBe(84);
  mock();
  await sync();
  const calls = vi.mocked(fetch).mock.calls.map(([url]) => new URL(String(url)));
  expect(calls.some((url) => url.searchParams.get("dimensions") === "day" && url.searchParams.get("endDate") === "2024-11-08")).toBe(false);
  expect(await db.analyticsDayCoverage.count()).toBe(365);
});

it("clears an overdue cache and purges on revoked access", async () => {
  await service.confirm(config, pending());
  mock();
  await sync();
  const verifiedAt = (await service.connection())!.verifiedAt!;
  const overdue = await service.snapshot(new Date(verifiedAt.getTime() + 30 * 86_400_000));
  expect(overdue).toMatchObject({ state: "ACTIVE", title: null, dailyMetrics: [], _count: { videos: 0 } });
  mock({ expired: true });
  await expect(sync()).rejects.toMatchObject({ notice: "expired" });
  expect(await service.snapshot()).toMatchObject({ state: "EXPIRED", dailyMetrics: [] });
  expect(await db.analyticsPeriod.count()).toBe(0);
  expect(await db.analyticsReport.count()).toBe(0);
  expect(secrets.size).toBe(0);
});

it("clears cached data immediately, retries revocation and preserves the local channel", async () => {
  await service.confirm(config, pending());
  mock({ revokeFailure: true });
  await sync();
  await expect(service.disconnect()).rejects.toMatchObject({ notice: "revoke" });
  expect(await service.snapshot()).toMatchObject({ state: "DISCONNECTING", dailyMetrics: [], _count: { videos: 0 } });
  await expect(sync()).rejects.toMatchObject({ notice: "staleConnection" });
  mock();
  expect(await service.disconnect()).toBe("disconnected");
  expect(await service.connection()).toBeNull();
  expect(secrets.size).toBe(0);
  expect(await db.channel.count({ where: { id: unwrittenStories } })).toBe(1);
});
