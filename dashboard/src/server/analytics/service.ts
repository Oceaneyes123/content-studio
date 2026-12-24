import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { AnalyticsConnection, AnalyticsReportType, Prisma, PrismaClient } from "../../generated/prisma/client";
import { AnalyticsError, noticeFor, refreshAccess, ownChannel, requireChannel, revokeAccess, uploads, type GoogleConfig } from "./google";
import { collectHistory } from "./history";
import { nextPacificMidnight, periodFor, periodInput, reportingYesterday, type ContentFilter, type Period } from "./period";
import type { AnalyticsVault, PendingConnection } from "./vault";

export const unwrittenStories = "unwritten-stories";
const cacheLifetime = 30 * 86_400_000;
const leaseLifetime = 5 * 60_000;
const released = { syncLeaseId: null, syncLeaseUntil: null };
export type SyncTrigger = "MANUAL" | "SCHEDULED";
const cacheFields = { title: null, thumbnailUrl: null, verifiedAt: null, lastSuccessfulSync: null, reportStart: null, reportEnd: null };

async function clearCache(tx: Prisma.TransactionClient) {
  await tx.channelDailyMetric.deleteMany({ where: { connectionId: unwrittenStories } });
  await tx.youTubeVideo.deleteMany({ where: { connectionId: unwrittenStories } });
  await tx.analyticsDayCoverage.deleteMany({ where: { connectionId: unwrittenStories } });
  await tx.analyticsPeriod.deleteMany({ where: { connectionId: unwrittenStories } });
  await tx.analyticsSyncRun.deleteMany({ where: { connectionId: unwrittenStories } });
  await tx.analyticsReport.deleteMany({ where: { connectionId: unwrittenStories } });
}

async function audit(tx: Prisma.TransactionClient, message: string) {
  await tx.activityLog.create({ data: { entity: "channel", entityId: unwrittenStories, message } });
}

const channelKey = { channelId: unwrittenStories };
const sameConnection = (connection: AnalyticsConnection) => ({
  ...channelKey, credentialRef: connection.credentialRef, state: connection.state,
});
const availableLease = (now: Date) => ({ OR: [{ syncLeaseUntil: null }, { syncLeaseUntil: { lte: now } }] });

export function analyticsService(db: PrismaClient, vault: AnalyticsVault) {
  const connection = () => db.analyticsConnection.findUnique({ where: channelKey });
  async function invalidate(existing: AnalyticsConnection, leaseId?: string) {
    const invalidated = await db.$transaction(async (tx) => {
      const updated = await tx.analyticsConnection.updateMany({
        where: { ...sameConnection(existing), ...(leaseId && { syncLeaseId: leaseId }) },
        data: { ...cacheFields, state: "EXPIRED", ...released },
      });
      if (updated.count) {
        await clearCache(tx);
        await audit(tx, "Cleared YouTube analytics after authorization failed");
      }
      return updated.count > 0;
    });
    if (invalidated) await vault.remove(existing.credentialRef);
  }

  return {
    connection,
    async snapshot(now = new Date()) {
      await db.$transaction(async (tx) => {
        const expired = await tx.analyticsConnection.updateMany({
          where: { ...channelKey, ...availableLease(now), verifiedAt: { lte: new Date(now.getTime() - cacheLifetime) } }, data: cacheFields,
        });
        if (expired.count) await clearCache(tx);
      });
      return db.analyticsConnection.findUnique({
        where: channelKey,
        include: {
          dailyMetrics: { where: { contentFilter: "ALL" }, orderBy: { day: "desc" }, take: 1 },
          _count: { select: { videos: true, historyCoverage: true } },
          syncRuns: { orderBy: { startedAt: "desc" }, take: 1 },
        },
      });
    },

    async periodData(period: Period, previous: Period, contentFilter: ContentFilter) {
      const key = { connectionId: unwrittenStories, contentFilter };
      const [current, prior, daily, videos] = await Promise.all([
        db.analyticsPeriod.findUnique({ where: { connectionId_start_end_contentFilter: { ...key, ...period } } }),
        db.analyticsPeriod.findUnique({ where: { connectionId_start_end_contentFilter: { ...key, ...previous } } }),
        db.channelDailyMetric.findMany({ where: { ...key, day: { gte: period.start, lte: period.end } }, orderBy: { day: "asc" } }),
        db.youTubeVideo.findMany({ where: { connectionId: unwrittenStories }, orderBy: { publishedAt: "desc" } }),
      ]);
      return { current, prior, daily, videos };
    },

    async withEpisodeAccess<T>(config: GoogleConfig, operation: (token: string, current: AnalyticsConnection) => Promise<T>) {
      const current = await connection();
      if (!current || current.state !== "ACTIVE") throw new AnalyticsError("expired");
      if (current.youtubeChannelId !== config.expectedChannelId) throw new AnalyticsError("wrongChannel");
      if (current.quotaPausedUntil && current.quotaPausedUntil > new Date()) throw new AnalyticsError("quota");
      if (!current.verifiedAt || Date.now() - current.verifiedAt.getTime() >= cacheLifetime) throw new AnalyticsError("staleConnection");
      const refresh = await vault.read(current.credentialRef);
      if (!refresh) throw new AnalyticsError("credentials");
      try {
        const token = await refreshAccess(config, refresh);
        requireChannel(await ownChannel(token), current.youtubeChannelId);
        return await operation(token, current);
      } catch (error) {
        const notice = noticeFor(error);
        if (notice === "expired" || notice === "wrongChannel") await invalidate(current);
        if (notice === "quota") await db.analyticsConnection.updateMany({
          where: sameConnection(current), data: { quotaPausedUntil: nextPacificMidnight() },
        });
        throw error;
      }
    },

    async reportHistory(type: AnalyticsReportType | undefined, index: number, reportId: string | undefined) {
      const connectionId = unwrittenStories;
      const where = { connectionId, ...(type && { type }) };
      const limit = 12;
      const [entries, count, selected, videos] = await Promise.all([
        db.analyticsReport.findMany({ where, orderBy: [{ end: "desc" }, { type: "asc" }], skip: index * limit, take: limit }),
        db.analyticsReport.count({ where }),
        reportId ? db.analyticsReport.findUnique({ where: { connectionId, id: reportId } }) : null,
        db.youTubeVideo.findMany({ where: { connectionId }, select: { videoId: true, title: true, publishedAt: true } }),
      ]);
      return { entries, report: selected ?? entries[0] ?? null, videos, hasNext: count > (index + 1) * limit };
    },

    async confirm(config: GoogleConfig, pending: PendingConnection) {
      const channel = requireChannel(pending.channel, config.expectedChannelId);
      if (pending.expiresAt <= Date.now()) throw new AnalyticsError("state");
      const credentialRef = randomUUID();
      await vault.store(credentialRef, pending.refreshToken);
      let previous: AnalyticsConnection | null;
      try {
        previous = await db.$transaction(async (tx) => {
          const existing = await tx.analyticsConnection.findUnique({ where: channelKey });
          if (existing?.youtubeChannelId && existing.youtubeChannelId !== channel.youtubeChannelId) throw new AnalyticsError("wrongChannel");
          if ((existing?.credentialRef ?? null) !== pending.priorRef || existing?.state === "DISCONNECTING") throw new AnalyticsError("staleConnection");
          const localChannel = await tx.channel.findUnique({ where: { id: unwrittenStories } });
          if (!localChannel) throw new AnalyticsError("missingChannel");
          const data = {
            credentialRef, state: "ACTIVE" as const, title: channel.title, thumbnailUrl: channel.thumbnailUrl,
            verifiedAt: existing?.verifiedAt ?? new Date(),
            ...released, quotaPausedUntil: null,
          };
          if (existing) {
            await tx.analyticsConnection.update({ where: channelKey, data });
          } else {
            await tx.analyticsConnection.create({
              data: { ...channelKey, ...data, youtubeChannelId: channel.youtubeChannelId },
            });
          }
          await audit(tx, existing ? "Reconnected YouTube analytics" : "Connected YouTube analytics");
          return existing;
        });
      } catch (error) {
        await vault.remove(credentialRef);
        throw error;
      }
      if (previous) await vault.remove(previous.credentialRef);
    },

    async sync(config: GoogleConfig, input: unknown, now = new Date(), trigger: SyncTrigger = "MANUAL", reportId?: unknown) {
      const yesterday = reportingYesterday(now);
      const selection = periodInput(input, yesterday);
      const regeneration = z.cuid().optional().safeParse(reportId);
      if (!regeneration.success || (regeneration.data && !(await db.analyticsReport.findUnique({
        where: { connectionId: unwrittenStories, id: regeneration.data }, select: { id: true },
      })))) throw new AnalyticsError("reportMissing");
      const existing = await connection();
      if (!existing || existing.state !== "ACTIVE") throw new AnalyticsError(existing?.state === "EXPIRED" ? "expired" : "staleConnection");
      if (existing.youtubeChannelId !== config.expectedChannelId) throw new AnalyticsError("wrongChannel");
      const leaseStart = new Date();
      const leaseId = randomUUID();
      const scope = { ...sameConnection(existing), syncLeaseId: leaseId };
      const claimed = await db.analyticsConnection.updateMany({
        where: { ...sameConnection(existing), AND: [
          availableLease(leaseStart), { OR: [{ quotaPausedUntil: null }, { quotaPausedUntil: { lte: leaseStart } }] },
        ] },
        data: { syncLeaseId: leaseId, syncLeaseUntil: new Date(leaseStart.getTime() + leaseLifetime), quotaPausedUntil: null },
      });
      if (!claimed.count) {
        const latest = await connection();
        throw new AnalyticsError(latest?.quotaPausedUntil && latest.quotaPausedUntil > leaseStart ? "quota" : "syncBusy");
      }
      async function checkpoint(tx: Prisma.TransactionClient) {
        const current = new Date();
        const updated = await tx.analyticsConnection.updateMany({
          where: { ...scope, syncLeaseUntil: { gt: current } },
          data: { syncLeaseUntil: new Date(current.getTime() + leaseLifetime) },
        });
        if (!updated.count) throw new AnalyticsError("staleConnection");
      }
      const heartbeat = setInterval(() => { void checkpoint(db).catch(() => undefined); }, 30_000);
      heartbeat.unref();
      let runId: string | undefined;
      try {
        const requested = periodFor(selection, yesterday)!;
        const run = await db.$transaction(async (tx) => {
          await checkpoint(tx);
          if (existing.verifiedAt && leaseStart.getTime() - existing.verifiedAt.getTime() >= cacheLifetime) {
            await clearCache(tx);
            await tx.analyticsConnection.update({ where: channelKey, data: cacheFields });
          }
          await tx.analyticsSyncRun.updateMany({
            where: { connectionId: unwrittenStories, status: "RUNNING" },
            data: { status: "FAILED", error: "interrupted", finishedAt: new Date() },
          });
          return tx.analyticsSyncRun.create({ data: {
            connectionId: unwrittenStories, trigger, contentFilter: selection.format,
            requestedStart: requested.start, requestedEnd: requested.end, startedAt: leaseStart,
          } });
        });
        runId = run.id;
        const refreshToken = await vault.read(existing.credentialRef);
        if (!refreshToken) throw new AnalyticsError("credentials");
        const accessToken = await refreshAccess(config, refreshToken);
        const channel = requireChannel(await ownChannel(accessToken), existing.youtubeChannelId);
        const videos = await uploads(accessToken, channel);
        return await collectHistory(db, existing, accessToken, channel, videos, selection, yesterday, {
          id: runId, trigger, checkpoint, now, regenerateId: regeneration.data,
        });
      } catch (error) {
        const failure = noticeFor(error);
        if (runId) {
          await db.analyticsSyncRun.updateMany({
            where: { id: runId, status: "RUNNING" }, data: { status: "FAILED", error: failure, finishedAt: new Date() },
          });
        }
        if (failure === "quota") {
          await db.analyticsConnection.updateMany({ where: scope, data: { quotaPausedUntil: nextPacificMidnight() } });
        }
        if (error instanceof AnalyticsError && ["expired", "wrongChannel"].includes(error.notice)) {
          await invalidate(existing, leaseId);
        }
        throw error;
      } finally {
        clearInterval(heartbeat);
        await db.analyticsConnection.updateMany({ where: scope, data: released });
      }
    },

    async disconnect() {
      const existing = await connection();
      if (!existing) return "disconnected";
      await db.$transaction(async (tx) => {
        const updated = await tx.analyticsConnection.updateMany({
          where: sameConnection(existing), data: { ...cacheFields, state: "DISCONNECTING", ...released },
        });
        if (!updated.count) throw new AnalyticsError("staleConnection");
        await clearCache(tx);
      });
      const token = await vault.read(existing.credentialRef);
      if (token) await revokeAccess(token);
      await vault.remove(existing.credentialRef);
      await db.$transaction(async (tx) => {
        const removed = await tx.analyticsConnection.deleteMany({
          where: { ...channelKey, credentialRef: existing.credentialRef, state: "DISCONNECTING" },
        });
        if (removed.count) await audit(tx, "Disconnected YouTube analytics");
      });
      return token || existing.state === "EXPIRED" ? "disconnected" : "revokeMissing";
    },
  };
}
