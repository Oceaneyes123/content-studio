import { z } from "zod";
import { Prisma, type AnalyticsConnection, type PrismaClient, type YouTubeVideo } from "../../generated/prisma/client";
import { AnalyticsError, publicationMetricsSchema, publicationPeriod, retentionPeriod, retentionSampleSchema, videoDetails, type GoogleConfig } from "./google";
import { addDays, type Period } from "./period";
import { calendarDay } from "./report-calendar";
import { unwrittenStories, type analyticsService } from "./service";

const pacific = "America/Los_Angeles";
export const videoIdSchema = z.string().trim().regex(/^[a-zA-Z0-9_-]{11}$/);
const publicationWindow = z.object({
  age: z.union([z.literal(0), z.literal(7), z.literal(28)]),
  start: z.iso.date(), end: z.iso.date(), metrics: publicationMetricsSchema.nullable(),
});
export const publicationSchema = z.array(publicationWindow);
export const retentionSchema = z.object({ start: z.iso.date(), end: z.iso.date(), samples: z.array(retentionSampleSchema) });
const episodeInput = z.object({
  videoId: videoIdSchema,
  story: z.string().trim().min(1).max(120).transform((value) => value.normalize("NFC").replace(/\s+/g, " ")),
  sequence: z.coerce.number().int().min(1).max(9999),
});
export const eligibleProduction = (production: { channelId: string; platform: string }) =>
  production.channelId === unwrittenStories && production.platform === "YouTube";

export function publicationWindows(publishedAt: Date) {
  const day = calendarDay(publishedAt, pacific).day;
  return [
    { age: 0, start: day, end: day },
    { age: 7, start: addDays(day, 1), end: addDays(day, 7) },
    { age: 28, start: addDays(day, 1), end: addDays(day, 28) },
  ] as const;
}

export function timedSamples(samples: z.infer<typeof retentionSampleSchema>[], duration: number) {
  const points = samples.map((point) => ({ ...point, seconds: duration * point.elapsedRatio }));
  const opening = duration >= 30 && points.length
    ? points.reduce((nearest, candidate) => Math.abs(candidate.seconds - 30) < Math.abs(nearest.seconds - 30) ? candidate : nearest)
    : null;
  return { points, opening };
}

export function watchLink(videoId: string, seconds?: number) {
  return "https://www.youtube.com/watch?" + new URLSearchParams({
    v: videoId, ...(seconds !== undefined && { t: String(Math.max(0, Math.round(seconds))) + "s" }),
  }).toString();
}

type Access = ReturnType<typeof analyticsService>;
const include = { analysis: true, productionLink: { include: { sceneMap: { select: { id: true } }, production: { include: { episode: true } } } } } as const;
type DisplayVideo = Prisma.YouTubeVideoGetPayload<{ include: typeof include }>;
const keyFor = (videoId: string) => ({ connectionId: unwrittenStories, videoId });

async function guard(tx: Prisma.TransactionClient, current: AnalyticsConnection) {
  if (!(await tx.analyticsConnection.findUnique({
    where: { channelId: current.channelId, state: "ACTIVE", credentialRef: current.credentialRef }, select: { channelId: true },
  }))) throw new AnalyticsError("staleConnection");
}

async function saveAnalysis(db: PrismaClient, current: AnalyticsConnection, video: YouTubeVideo,
    data: Pick<Prisma.YouTubeEpisodeAnalysisUncheckedCreateInput, "publication" | "retention">) {
  await db.$transaction(async (tx) => {
    await guard(tx, current);
    const key = keyFor(video.videoId);
    const persisted = await tx.youTubeVideo.findUnique({ where: { connectionId_videoId: key } });
    if (!persisted || video.publishedAt.getTime() !== persisted.publishedAt.getTime() ||
        video.durationSeconds !== persisted.durationSeconds || video.privacyStatus !== persisted.privacyStatus) {
      throw new AnalyticsError("staleConnection");
    }
    await tx.youTubeEpisodeAnalysis.upsert({
      where: { connectionId_videoId: key }, create: { ...key, ...data }, update: data,
    });
  });
}

export function episodeService(db: PrismaClient, access: Access) {
  const findVideo = (videoId: string) => db.youTubeVideo.findUnique({ where: { connectionId_videoId: keyFor(videoId) }, include });
  async function peers(video: DisplayVideo) {
    const production = video.productionLink?.production;
    if (!production?.episode || !eligibleProduction(production)) return [];
    return db.youTubeVideo.findMany({
      where: {
        connectionId: unwrittenStories,
        OR: video.contentType ? [{ contentType: video.contentType }, { contentType: null }] : [{ contentType: null }],
        productionLink: { production: {
          channelId: unwrittenStories, platform: "YouTube", formatId: production.formatId,
          episode: { storyKey: production.episode.storyKey },
        } },
      }, include,
    }).then((rows) => rows.sort((a, b) =>
      a.productionLink!.production.episode!.sequence - b.productionLink!.production.episode!.sequence));
  }
  async function requireVideo(input: unknown) {
    const id = videoIdSchema.safeParse(input);
    const video = id.success ? await findVideo(id.data) : null;
    if (!video) throw new AnalyticsError("videoMissing");
    return video;
  }
  async function savePublication(token: string, current: AnalyticsConnection, video: YouTubeVideo) {
    if (video.privacyStatus !== "public" || !current.reportEnd) return;
    const windows = publicationWindows(video.publishedAt).filter(({ end }) => end <= current.reportEnd!);
    const publication = await Promise.all(windows.map(async (window) => ({
      ...window, metrics: await publicationPeriod(token, window, video.videoId),
    })));
    await saveAnalysis(db, current, video, { publication });
  }
  return {
    async detail(id: string) {
      const connection = await access.snapshot();
      return connection?.state === "ACTIVE" ? { video: await findVideo(id), latest: connection.reportEnd } : null;
    },
    async production(id: string) {
      const connection = await access.snapshot();
      const assignment = await db.productionEpisode.findUnique({ where: { productionId: id } });
      const link = connection?.state === "ACTIVE" ? await db.youTubeProductionLink.findUnique({ where: { productionId: id } }) : null;
      const video = link ? await findVideo(link.videoId) : null;
      return { assignment, video, latest: connection?.reportEnd ?? null, peers: video ? await peers(video) : [] };
    },
    async link(config: GoogleConfig, productionId: string, raw: unknown, removal?: { expectedMapId: string; confirmed: boolean }) {
      const result = episodeInput.safeParse(raw);
      if (!result.success) throw new AnalyticsError("episodeInput");
      const { videoId, story, sequence } = result.data;
      const storyKey = story.toLocaleLowerCase("en-US");
      const cached = await requireVideo(videoId);
      await access.withEpisodeAccess(config, async (token, current) => {
        const [confirmed] = await videoDetails(token, current.youtubeChannelId, [videoId]);
        if (!confirmed || confirmed.videoId !== cached.videoId) throw new AnalyticsError("videoMissing");
        await db.$transaction(async (tx) => {
          await guard(tx, current);
          const production = await tx.production.findUnique({ where: { id: productionId } });
          if (!production || !eligibleProduction(production)) throw new AnalyticsError("productionChannel");
          const key = keyFor(videoId);
          const occupying = await tx.youTubeProductionLink.findUnique({ where: { connectionId_videoId: key } });
          if (occupying && occupying.productionId !== productionId) throw new AnalyticsError("videoLinked");
          const assignment = { channelId: unwrittenStories, story, storyKey, sequence };
          const sameSlot = await tx.productionEpisode.findUnique({
            where: { channelId_storyKey_sequence: { channelId: unwrittenStories, storyKey, sequence } },
          });
          if (sameSlot && sameSlot.productionId !== productionId) throw new AnalyticsError("episodeSlot");
          const priorLink = await tx.youTubeProductionLink.findUnique({ where: { productionId }, include: { sceneMap: true } });
          if (priorLink && (priorLink.connectionId !== key.connectionId || priorLink.videoId !== key.videoId) && priorLink.sceneMap && (!removal?.confirmed || removal.expectedMapId !== priorLink.sceneMap.id)) throw new AnalyticsError("sceneMapConfirmation");
          const previous = await tx.youTubeVideo.findUnique({ where: { connectionId_videoId: key } });
          if (!previous) throw new AnalyticsError("staleConnection");
          const video = await tx.youTubeVideo.update({ where: { connectionId_videoId: key }, data: confirmed });
          if (previous.publishedAt.getTime() !== video.publishedAt.getTime() || previous.durationSeconds !== video.durationSeconds || previous.privacyStatus !== video.privacyStatus) {
            await tx.youTubeEpisodeAnalysis.deleteMany({ where: key });
            await tx.episodeSceneMap.deleteMany({ where: key });
          }
          await tx.productionEpisode.upsert({
            where: { productionId }, create: { productionId, ...assignment }, update: assignment,
          });
          if (priorLink && (priorLink.connectionId !== key.connectionId || priorLink.videoId !== key.videoId)) await tx.episodeSceneMap.deleteMany({ where: { productionId } });
          await tx.youTubeProductionLink.upsert({ where: { productionId }, create: { productionId, ...key }, update: key });
          await tx.activityLog.create({ data: { entity: "production", entityId: productionId, message: "Saved YouTube episode link" } });
        });
      });
    },
    async unlink(productionId: string, removal?: { expectedMapId: string; confirmed: boolean }) {
      await db.$transaction(async (tx) => {
        const map = await tx.episodeSceneMap.findUnique({ where: { productionId } });
        if (map && (!removal?.confirmed || removal.expectedMapId !== map.id)) throw new AnalyticsError("sceneMapConfirmation");
        if (!map && removal) throw new AnalyticsError("staleConnection");
        const removed = await tx.youTubeProductionLink.deleteMany({ where: { productionId } });
        if (removed.count) await tx.activityLog.create({
          data: { entity: "production", entityId: productionId, message: "Unlinked YouTube episode" },
        });
      });
    },
    async loadPublication(config: GoogleConfig, videoId: string, includeStory: boolean) {
      const video = await requireVideo(videoId);
      const group = includeStory ? await peers(video) : [];
      const targets = group.length ? group : [video];
      await access.withEpisodeAccess(config, async (token, current) => {
        for (const target of targets) await savePublication(token, current, target);
      });
    },
    async loadRetention(config: GoogleConfig, videoId: string) {
      const video = await requireVideo(videoId);
      if (video.durationSeconds == null || video.durationSeconds < 30) return;
      await access.withEpisodeAccess(config, async (token, current) => {
        const start = calendarDay(video.publishedAt, pacific).day;
        const end = current.reportEnd;
        if (!end || start > end) return;
        const period: Period = { start, end };
        let samples: Awaited<ReturnType<typeof retentionPeriod>>;
        try {
          samples = await retentionPeriod(token, period, video.videoId);
        } catch (error) {
          if (!(error instanceof AnalyticsError) || error.notice !== "report") throw error;
          samples = [];
        }
        await saveAnalysis(db, current, video, { retention: { ...period, samples } });
      });
    },
  };
}
