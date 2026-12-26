import { createHash } from "node:crypto";
import { z } from "zod";
import { type Prisma, type PrismaClient } from "../../generated/prisma/client";
import { eligibleProduction, retentionSchema } from "./episodes";
import { publishedTimelineSchema, resolveRetentionInterval, validateMapping } from "./scene-timeline";
import { unwrittenStories } from "./service";
export class SceneReviewError extends Error { constructor(readonly code: "invalid" | "unavailable" | "stale" | "confirmation") { super(code); } }
const noteInput = z.object({ shotId: z.string().trim().min(1).max(500), elapsedRatio: z.number().finite(), sourceStart: z.iso.date(), sourceEnd: z.iso.date(), body: z.string().trim().min(1).max(4000) }).strict();
async function linkedVideo(tx: Prisma.TransactionClient, productionId: string) {
  const link = await tx.youTubeProductionLink.findUnique({ where: { productionId }, include: { production: true, video: { include: { connection: true, analysis: true } }, sceneMap: true } });
  if (!link || link.connectionId !== unwrittenStories || !eligibleProduction(link.production) || link.video.connection.state !== "ACTIVE") throw new SceneReviewError("unavailable");
  return link;
}
async function currentMap(tx: Prisma.TransactionClient, productionId: string, expectedMapId: string) {
  const link = await linkedVideo(tx, productionId); const map = link.sceneMap;
  if (!map || map.id !== expectedMapId || map.connectionId !== link.connectionId || map.videoId !== link.videoId || map.publishedAt.getTime() !== link.video.publishedAt.getTime() || map.durationSeconds !== link.video.durationSeconds || map.privacyStatus !== link.video.privacyStatus || link.video.privacyStatus !== "public") throw new SceneReviewError("stale");
  const parsed = publishedTimelineSchema.safeParse(map.manifest);
  if (!parsed.success || !validateMapping(parsed.data, productionId, link.video) || parsed.data.revision !== map.revision || createHash("sha256").update(JSON.stringify(parsed.data)).digest("hex") !== map.digest) throw new SceneReviewError("stale");
  return { link, map, timeline: parsed.data };
}
export function sceneReviewService(db: PrismaClient, access: { snapshot(): PromiseLike<{ state: string } | null> }) {
  async function checkAccess() { if ((await access.snapshot())?.state !== "ACTIVE") throw new SceneReviewError("unavailable"); }
  return {
    async get(productionId: string) { await checkAccess(); return db.$transaction(async (tx) => { const link = await linkedVideo(tx, productionId); if (!link.sceneMap) return null; const current = await currentMap(tx, productionId, link.sceneMap.id); const notes = await tx.episodeSceneNote.findMany({ where: { mapId: current.map.id }, orderBy: { createdAt: "asc" } }); return { map: current.map, timeline: current.timeline, notes }; }); },
    async confirm(productionId: string, raw: unknown, options: { confirmed: boolean; expectedMapId: string | null; replaceConfirmed?: boolean }) {
      await checkAccess(); const parsed = publishedTimelineSchema.safeParse(raw); if (!parsed.success) throw new SceneReviewError("invalid"); if (!options.confirmed) throw new SceneReviewError("confirmation"); const timeline = parsed.data; const digest = createHash("sha256").update(JSON.stringify(timeline)).digest("hex");
      return db.$transaction(async (tx) => { const link = await linkedVideo(tx, productionId); if (!validateMapping(timeline, productionId, link.video)) throw new SceneReviewError("invalid"); if ((link.sceneMap?.id ?? null) !== options.expectedMapId) throw new SceneReviewError("stale"); if (link.sceneMap && !options.replaceConfirmed) throw new SceneReviewError("confirmation"); if (link.sceneMap) await tx.episodeSceneMap.delete({ where: { id: link.sceneMap.id } }); return tx.episodeSceneMap.create({ data: { productionId, connectionId: link.connectionId, videoId: link.videoId, revision: timeline.revision, digest, durationSeconds: link.video.durationSeconds!, publishedAt: link.video.publishedAt, privacyStatus: link.video.privacyStatus!, manifest: timeline } }); });
    },
    async remove(productionId: string, expectedMapId: string, confirmed: boolean) { await checkAccess(); if (!confirmed) throw new SceneReviewError("confirmation"); return db.$transaction(async (tx) => { const { map } = await currentMap(tx, productionId, expectedMapId); await tx.episodeSceneMap.delete({ where: { id: map.id } }); }); },
    async saveNote(productionId: string, expectedMapId: string, raw: unknown, noteId?: string) {
      await checkAccess(); const parsed = noteInput.safeParse(raw); if (!parsed.success) throw new SceneReviewError("invalid"); const note = parsed.data;
      return db.$transaction(async (tx) => { const { link, map, timeline } = await currentMap(tx, productionId, expectedMapId);
        if (noteId) { const prior = await tx.episodeSceneNote.findFirst({ where: { id: noteId, mapId: map.id } }); if (!prior) throw new SceneReviewError("stale"); if (prior.shotId !== note.shotId || prior.elapsedRatio !== note.elapsedRatio || prior.sourceStart !== note.sourceStart || prior.sourceEnd !== note.sourceEnd) throw new SceneReviewError("invalid"); return tx.episodeSceneNote.update({ where: { id: noteId }, data: { body: note.body } }); }
        const retention = retentionSchema.safeParse(link.video.analysis?.retention); const interval = resolveRetentionInterval(note.elapsedRatio, link.video.durationSeconds!, timeline.shots);
        if (!retention.success || retention.data.start !== note.sourceStart || retention.data.end !== note.sourceEnd || !retention.data.samples.some((sample) => sample.elapsedRatio === note.elapsedRatio) || !interval?.shots.some((shot) => shot.id === note.shotId)) throw new SceneReviewError("invalid");
        return tx.episodeSceneNote.create({ data: { ...note, mapId: map.id } }); });
    },
    async deleteNote(productionId: string, expectedMapId: string, noteId: string) { await checkAccess(); return db.$transaction(async (tx) => { const { map } = await currentMap(tx, productionId, expectedMapId); const removed = await tx.episodeSceneNote.deleteMany({ where: { id: noteId, mapId: map.id } }); if (!removed.count) throw new SceneReviewError("stale"); }); },
  };
}
