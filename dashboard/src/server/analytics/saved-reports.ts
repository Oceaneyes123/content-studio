import { z } from "zod";
import type { AnalyticsReport, Prisma, PrismaClient } from "../../generated/prisma/client";
import {
  AnalyticsError, audienceMetricsSchema, audiencePeriod, channelDays, channelMetricsSchema, channelPeriods,
  episodeMetricsSchema, trafficMetricsSchema, trafficPeriods, videoPeriods,
} from "./google";
import { addDays, periodDays, type Period } from "./period";
import { calendarDay, dueReports, reportComparison, reportPeriod, reportTimeZone, reportTypes } from "./report-calendar";

export const reportContentSchema = z.object({
  current: channelMetricsSchema,
  previous: channelMetricsSchema.nullable(),
  episodes: episodeMetricsSchema,
  olderEpisodes: episodeMetricsSchema,
  uploads: z.array(z.string()),
  traffic: trafficMetricsSchema.nullable(),
  audience: audienceMetricsSchema.nullable(),
});
export const missingDaysSchema = z.array(z.iso.date());
type ReportContent = z.infer<typeof reportContentSchema>;
type Upload = { videoId: string; publishedAt: Date };
type ReportContext = {
  connectionId: string; token: string; uploads: Upload[]; latest: string; now: Date;
  checkpoint: (tx: Prisma.TransactionClient) => Promise<void>; regenerateId?: string;
};

export async function forgetRemovedVideos(tx: Prisma.TransactionClient, connectionId: string, removed: string[]) {
  const removedIds = new Set(removed);
  const reports = await tx.analyticsReport.findMany({ where: { connectionId, status: "SAVED" }, select: { id: true, content: true } });
  for (const report of reports) {
    const parsed = reportContentSchema.safeParse(report.content);
    if (!parsed.success) continue;
    const { episodes, olderEpisodes, uploads } = parsed.data;
    const next = {
      ...parsed.data, episodes: episodes.filter(({ videoId }) => !removedIds.has(videoId)),
      olderEpisodes: olderEpisodes.filter(({ videoId }) => !removedIds.has(videoId)), uploads: uploads.filter((id) => !removedIds.has(id)),
    };
    if (next.episodes.length !== episodes.length || next.olderEpisodes.length !== olderEpisodes.length || next.uploads.length !== uploads.length) {
      await tx.analyticsReport.update({ where: { id: report.id }, data: { content: next } });
    }
  }
}

function unavailableSource(error: unknown) {
  return error instanceof AnalyticsError && (error.notice === "api" || error.notice === "report");
}

function inPeriod(day: string, period: Period) {
  return day >= period.start && day <= period.end;
}

export async function generateDueReports(db: PrismaClient, context: ReportContext) {
  const { connectionId, token, uploads, latest, checkpoint, regenerateId } = context;
  const zone = (await db.settings.findUnique({ where: { id: "workspace" }, select: { timeZone: true } }))?.timeZone ?? reportTimeZone;
  const due = dueReports(context.now, zone, latest);
  const historyStart = addDays(latest, -364);
  const uploadsById = new Map(uploads.map((video) => [video.videoId, calendarDay(video.publishedAt, "America/Los_Angeles").day]));
  const videoIds = [...uploadsById.keys()];

  await db.$transaction(async (tx) => {
    await checkpoint(tx);
    for (const type of reportTypes) {
      const newest = await tx.analyticsReport.findFirst({ where: { connectionId, type }, orderBy: { end: "desc" } });
      const periods = [];
      // Walk backward so even after a long gap we stay inside the retained reporting history.
      for (let period = due[type]; period.start >= historyStart && (!newest || period.end > newest.end);) {
        periods.push({ ...period, connectionId, type });
        const prior = reportComparison(type, period);
        if (!newest) break;
        period = prior ?? reportPeriod(type, addDays(period.start, -1));
      }
      if (periods.length) await tx.analyticsReport.createMany({ data: periods });
    }
  });

  async function waitFor(report: AnalyticsReport, waitingFor: string, pendingDays: string[]) {
    if (report.status === "PENDING") {
      await db.$transaction(async (tx) => {
        await checkpoint(tx);
        await tx.analyticsReport.update({ where: { id: report.id }, data: { waitingFor, pendingDays } });
      });
    }
    return false;
  }

  async function save(report: AnalyticsReport, regenerate: boolean) {
    const period = { start: report.start, end: report.end };
    const comparison = reportComparison(report.type, period);
    const required = [...(comparison ? periodDays(comparison) : []), ...periodDays(period)];
    const wholeRange = { start: comparison?.start ?? period.start, end: period.end };
    try {
      const key = { connectionId, day: { gte: wholeRange.start, lte: wholeRange.end } };
      const [days, coverage] = await Promise.all([
        regenerate ? channelDays(token, wholeRange) : db.channelDailyMetric.findMany({ where: { ...key, contentFilter: "ALL" } }),
        regenerate ? Promise.resolve(null) : db.analyticsDayCoverage.findMany({ where: key }),
      ]);
      const metrics = new Map(days.filter((row) => row.contentFilter === "ALL").map((row) => [row.day, row]));
      const checked = coverage && new Map(coverage.map((day) => [day.day, day]));
      const missing = required.filter((day) => {
        const entry = checked?.get(day);
        return day > latest || !metrics.has(day) || (checked && (!entry?.channelChecked || (inPeriod(day, period) && !entry.videoChecked)));
      });
      if (missing.length) return waitFor(report, "coverage", missing);

      let current;
      let previous = null;
      let episodes;
      let traffic = null;
      let audience = null;
      if (report.type === "DAILY" && !regenerate) {
        const daily = metrics.get(period.start)!;
        current = {
          views: Number(daily.views), estimatedMinutes: daily.estimatedMinutes, averageViewSeconds: daily.averageViewSeconds,
          subscribersGained: Number(daily.subscribersGained), subscribersLost: Number(daily.subscribersLost),
        };
        episodes = (await db.videoDailyMetric.findMany({ where: { connectionId, day: period.start } })).map((row) => ({
          videoId: row.videoId, contentType: row.contentType, views: Number(row.views), estimatedMinutes: row.estimatedMinutes,
          averagePercentage: row.averagePercentage, subscribersGained: Number(row.subscribersGained),
        }));
      } else {
        const [currentPeriod, priorPeriod, results] = await Promise.all([
          channelPeriods(token, period),
          comparison ? channelPeriods(token, comparison) : Promise.resolve(null),
          videoPeriods(token, period, videoIds),
        ]);
        current = currentPeriod.get("ALL");
        previous = priorPeriod?.get("ALL") ?? null;
        episodes = results;
      }
      if (!current || (comparison && !previous)) return waitFor(report, "totals", []);
      if (report.type === "WEEKLY") {
        traffic = (await trafficPeriods(token, period)).filter(({ contentFilter }) => contentFilter === "ALL")
          .map(({ source, views, estimatedMinutes }) => ({ source, views, estimatedMinutes }));
      }
      if (report.type === "MONTHLY") {
        audience = await audiencePeriod(token, period).catch((error: unknown) => {
          if (unavailableSource(error)) return null;
          throw error;
        });
      }
      const ranked = episodes.filter(({ videoId, views }) => views > 0 && uploadsById.has(videoId))
        .sort((first, second) => second.views - first.views || first.videoId.localeCompare(second.videoId));
      const recentStart = addDays(period.end, -6);
      const content: ReportContent = {
        current, previous, episodes: ranked.slice(0, 5),
        olderEpisodes: report.type === "WEEKLY" ? ranked.filter(({ videoId }) => uploadsById.get(videoId)! < period.start).slice(0, 5) : [],
        uploads: report.type === "DAILY" ? [...uploadsById.entries()]
          .filter(([, day]) => day >= recentStart && day <= period.end)
          .sort((a, b) => b[1].localeCompare(a[1])).map(([id]) => id) : [],
        traffic, audience,
      };
      await db.$transaction(async (tx) => {
        await checkpoint(tx);
        const sourceKey = { connectionId, ...period, contentFilter: "ALL" };
        const sourceData = { channel: current, episodes, ...(traffic && { traffic }), updatedAt: new Date() };
        await tx.analyticsPeriod.upsert({
          where: { connectionId_start_end_contentFilter: sourceKey }, create: { ...sourceKey, ...sourceData }, update: sourceData,
        });
        if (comparison && previous) {
          const priorKey = { connectionId, ...comparison, contentFilter: "ALL" };
          const priorData = { channel: previous, updatedAt: new Date() };
          await tx.analyticsPeriod.upsert({
            where: { connectionId_start_end_contentFilter: priorKey }, create: { ...priorKey, ...priorData }, update: priorData,
          });
        }
        await tx.analyticsReport.update({
          where: { id: report.id },
          data: { status: "SAVED", content, generatedAt: new Date(), waitingFor: null, pendingDays: [] },
        });
      });
      return true;
    } catch (error) {
      if (unavailableSource(error)) return waitFor(report, "source", []);
      throw error;
    }
  }

  let regeneration: "reportRevised" | "reportPending" | undefined;
  if (regenerateId) {
    const report = await db.analyticsReport.findUnique({ where: { id: regenerateId, connectionId } });
    if (!report) throw new AnalyticsError("reportMissing");
    regeneration = await save(report, true) ? "reportRevised" : "reportPending";
  }
  for (const type of reportTypes) {
    const pending = await db.analyticsReport.findMany({
      where: { connectionId, type, status: "PENDING", start: { gte: historyStart }, ...(regenerateId && { id: { not: regenerateId } }) },
      orderBy: { end: "desc" }, take: type === "DAILY" ? 30 : 4,
    });
    for (const report of pending) await save(report, false);
  }
  return regeneration;
}
