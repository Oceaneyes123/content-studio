import { Prisma, type AnalyticsConnection, type PrismaClient } from "../../generated/prisma/client";
import { AnalyticsError, channelDays, channelPeriods, trafficPeriods, videoDays, videoPeriods, type ChannelIdentity, type VideoDetails } from "./google";
import { addDays, formats, periodDays, periodFor, presets, previousPeriod, type Period, type PeriodInput } from "./period";
import type { SyncTrigger } from "./service";
import { forgetRemovedVideos, generateDueReports } from "./saved-reports";

const historyLength = 365;
const batchLength = 28;
const channelEarliest = "2005-04-23";

export async function collectHistory(db: PrismaClient, connection: AnalyticsConnection, token: string, identity: ChannelIdentity,
    videos: VideoDetails[], selection: PeriodInput, yesterday: string,
    run: { id: string; trigger: SyncTrigger; checkpoint: (tx: Prisma.TransactionClient) => Promise<void>; now: Date; regenerateId?: string }) {
  const connectionId = connection.channelId;
  const active = { channelId: connectionId, credentialRef: connection.credentialRef, state: "ACTIVE" as const };
  const ids = videos.map(({ videoId }) => videoId);
  const idSet = new Set(ids);
  async function recordCoverage(tx: Prisma.TransactionClient) {
    const [coveredDays, channelDays, videoDays] = await Promise.all([
      tx.analyticsDayCoverage.count({ where: { connectionId, channelChecked: true, videoChecked: true } }),
      tx.analyticsDayCoverage.count({ where: { connectionId, channelChecked: true } }),
      tx.analyticsDayCoverage.count({ where: { connectionId, videoChecked: true } }),
    ]);
    await tx.analyticsSyncRun.update({ where: { id: run.id }, data: { coveredDays, channelDays, videoDays } });
  }

  async function saveBatch(period: Period, needed = { channel: true, video: true }, measured?: Awaited<ReturnType<typeof channelDays>>) {
    const [channel, episode] = await Promise.all([
      needed.channel ? measured ?? channelDays(token, period) : null,
      needed.video ? videoDays(token, period, ids) : null,
    ]);
    if (episode?.some((row) => !idSet.has(row.videoId))) throw new AnalyticsError("report");
    await db.$transaction(async (tx) => {
      await run.checkpoint(tx);
      const where = { connectionId, day: { gte: period.start, lte: period.end } };
      if (channel) {
        await tx.channelDailyMetric.deleteMany({ where });
        await tx.channelDailyMetric.createMany({ data: channel.map((row) => ({
          ...row, connectionId, views: BigInt(row.views), subscribersGained: BigInt(row.subscribersGained), subscribersLost: BigInt(row.subscribersLost),
        })) });
      }
      if (episode) {
        await tx.videoDailyMetric.deleteMany({ where });
        await tx.videoDailyMetric.createMany({ data: episode.map((row) => ({
          ...row, connectionId, views: BigInt(row.views), subscribersGained: BigInt(row.subscribersGained),
        })) });
      }
      for (const day of periodDays(period)) {
        const key = { connectionId, day };
        await tx.analyticsDayCoverage.upsert({
          where: { connectionId_day: key },
          create: { ...key, channelChecked: needed.channel, videoChecked: needed.video },
          update: { ...(needed.channel && { channelChecked: true }), ...(needed.video && { videoChecked: true }) },
        });
      }
      await recordCoverage(tx);
    });
  }

  async function savePeriod(period: Period, breakdowns: boolean) {
    const channelRequest = period.start >= channelEarliest ? channelPeriods(token, period) : Promise.resolve(new Map());
    const [channel, episodes, traffic] = await Promise.all([
      channelRequest,
      breakdowns ? videoPeriods(token, period, ids) : Promise.resolve(null),
      breakdowns ? trafficPeriods(token, period) : Promise.resolve(null),
    ]);
    if (episodes?.some((episode) => !idSet.has(episode.videoId))) throw new AnalyticsError("report");
    await db.$transaction(async (tx) => {
      await run.checkpoint(tx);
      for (const contentFilter of formats) {
        const key = { connectionId, ...period, contentFilter };
        const values = {
          updatedAt: new Date(),
          channel: channel.get(contentFilter) ?? Prisma.DbNull,
          ...(episodes && { episodes: episodes.filter((row) => contentFilter === "ALL" || row.contentType === contentFilter) }),
          ...(traffic && { traffic: traffic.filter((row) => row.contentFilter === contentFilter).map(({ source, views, estimatedMinutes }) => ({ source, views, estimatedMinutes })) }),
        };
        await tx.analyticsPeriod.upsert({ where: { connectionId_start_end_contentFilter: key }, create: { ...key, ...values }, update: values });
      }
      if (episodes) {
        const types = new Map<string, Set<string>>();
        for (const { videoId, contentType } of episodes) {
          if (!types.has(videoId)) types.set(videoId, new Set());
          types.get(videoId)!.add(contentType);
        }
        for (const [videoId, videoTypes] of types) {
          if (videoTypes.size === 1) await tx.youTubeVideo.update({
            where: { connectionId_videoId: { connectionId, videoId } }, data: { contentType: [...videoTypes][0] },
          });
        }
      }
      await tx.analyticsSyncRun.update({ where: { id: run.id }, data: {
        channelPeriods: { increment: 1 },
        ...(breakdowns && { videoPeriods: { increment: 1 }, trafficPeriods: { increment: 1 } }),
      } });
    });
  }

  {
    const recentStart = addDays(yesterday, -34);
    const recent = await channelDays(token, { start: recentStart, end: yesterday });
    const latest = recent.filter(({ contentFilter }) => contentFilter === "ALL").map(({ day }) => day).sort().at(-1) ?? null;
    const historyStart = latest ? addDays(latest, 1 - historyLength) : null;
    await db.$transaction(async (tx) => {
      await run.checkpoint(tx);
      const existing = await tx.youTubeVideo.findMany({ where: { connectionId } });
      const existingById = new Map(existing.map((video) => [video.videoId, video]));
      const removed = existing.filter(({ videoId }) => !idSet.has(videoId)).map(({ videoId }) => videoId);
      if (removed.length) {
        await tx.youTubeVideo.deleteMany({ where: { connectionId, videoId: { in: removed } } });
        await tx.analyticsPeriod.deleteMany({ where: { connectionId } });
        await forgetRemovedVideos(tx, connectionId, removed);
      }
      for (const video of videos) {
        const key = { connectionId, videoId: video.videoId };
        const previous = existingById.get(video.videoId);
        if (previous && (previous.publishedAt.getTime() !== video.publishedAt.getTime() ||
            previous.durationSeconds !== video.durationSeconds || previous.privacyStatus !== video.privacyStatus)) {
          await tx.youTubeEpisodeAnalysis.deleteMany({ where: key });
          await tx.episodeSceneMap.deleteMany({ where: key });
        }
        await tx.youTubeVideo.upsert({
          where: { connectionId_videoId: key }, create: { ...key, ...video },
          update: video,
        });
      }
      const newUploads = videos.some(({ videoId }) => !existingById.has(videoId));
      if (newUploads) await tx.analyticsDayCoverage.updateMany({ where: { connectionId }, data: { videoChecked: false } });
      if (historyStart) {
        const old = { connectionId, day: { lt: historyStart } };
        await tx.analyticsDayCoverage.deleteMany({ where: old });
        await tx.channelDailyMetric.deleteMany({ where: old });
        await tx.videoDailyMetric.deleteMany({ where: old });
      }
      await tx.analyticsConnection.update({ where: active, data: { title: identity.title, thumbnailUrl: identity.thumbnailUrl, verifiedAt: new Date() } });
      await recordCoverage(tx);
    });
    if (!latest || !historyStart) throw new AnalyticsError("reportingLag");

    const recentLength = run.trigger === "SCHEDULED" ? 7 : batchLength;
    const first = { start: addDays(latest, 1 - recentLength), end: latest };
    const second = run.trigger === "MANUAL" ? previousPeriod(first) : null;
    await saveBatch(first, undefined, first.start >= recentStart ? recent.filter(({ day }) => day >= first.start && day <= first.end) : undefined);
    if (second) await saveBatch(second);
    await db.$transaction(async (tx) => {
      await run.checkpoint(tx);
      await tx.analyticsConnection.update({ where: active, data: { reportStart: addDays(latest, 1 - batchLength), reportEnd: latest } });
    });

    const selected = periodFor(selection, latest);
    const candidates = [selected, ...presets.map((days) => periodFor({ ...selection, days }, latest))];
    const loaded = new Map<string, boolean>();
    for (const period of candidates) {
      if (!period) continue;
      const key = period.start + "/" + period.end;
      if (!loaded.get(key)) {
        await savePeriod(period, true);
        loaded.set(key, true);
      }
      const previous = previousPeriod(period);
      const previousKey = previous.start + "/" + previous.end;
      if (!loaded.has(previousKey)) {
        await savePeriod(previous, false);
        loaded.set(previousKey, false);
      }
    }

    const coverage = new Map((await db.analyticsDayCoverage.findMany({ where: { connectionId } })).map((day) => [day.day, day]));
    for (let end = addDays((second ?? first).start, -1); end >= historyStart; end = addDays(end, -batchLength)) {
      const start = addDays(end, 1 - batchLength);
      const period = { start: start < historyStart ? historyStart : start, end };
      const days = periodDays(period);
      const missingChannel = days.filter((day) => !coverage.get(day)?.channelChecked);
      const missingVideo = days.filter((day) => !coverage.get(day)?.videoChecked);
      const missing = [...new Set([...missingChannel, ...missingVideo])].sort();
      if (missing.length) await saveBatch({ start: missing[0], end: missing.at(-1)! }, {
        channel: missingChannel.length > 0, video: missingVideo.length > 0,
      });
    }
    const regenerated = await generateDueReports(db, {
      connectionId, token, uploads: videos, latest, now: run.now, checkpoint: run.checkpoint, regenerateId: run.regenerateId,
    });
    await db.$transaction(async (tx) => {
      await run.checkpoint(tx);
      await tx.analyticsConnection.update({ where: active, data: { lastSuccessfulSync: new Date() } });
      await tx.analyticsSyncRun.update({ where: { id: run.id }, data: { status: "COMPLETED", finishedAt: new Date() } });
      await tx.activityLog.create({ data: { entity: "channel", entityId: connectionId, message: "Imported YouTube analytics history" } });
    });
    if (regenerated) return regenerated;
    if (!selected) return "reportingLag" as const;
    return "refreshed" as const;
  }
}
