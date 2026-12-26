import { z } from "zod";
const boundedText = z.string().trim().min(1).max(500);
const shotSchema = z.object({ id: boundedText, sceneId: boundedText, sceneLabel: boundedText.optional(), start: z.number().finite().nonnegative(), end: z.number().finite().positive(), text: z.string().max(4000).optional(), camera: z.object({ recipe: boundedText, reason: z.string().max(2000).optional(), set: boundedText.optional() }).strict().optional() }).strict();
export const publishedTimelineSchema = z.object({ schemaVersion: z.literal(1), productionId: boundedText, videoId: z.string().regex(/^[a-zA-Z0-9_-]{11}$/), revision: boundedText, timingBasis: z.literal("published-cut"), durationSeconds: z.number().finite().positive().max(86400), source: z.object({ timingRevision: boundedText, cameraRevision: boundedText, scriptRevision: boundedText.optional(), audioRevision: boundedText.optional(), alignmentRevision: boundedText.optional() }).strict(), shots: z.array(shotSchema).min(1).max(10000) }).strict().superRefine((timeline, context) => {
  const ids = new Set<string>();
  timeline.shots.forEach((shot, index) => {
    if (ids.has(shot.id) || shot.end <= shot.start || shot.end > timeline.durationSeconds || (index > 0 && shot.start < timeline.shots[index - 1].end)) context.addIssue({ code: "custom", message: "Shots must have unique IDs and ordered, non-overlapping bounds within the duration", path: ["shots", index] });
    ids.add(shot.id);
  });
});
export type PublishedTimeline = z.infer<typeof publishedTimelineSchema>;
export function validateMapping(timeline: PublishedTimeline, productionId: string, video: { videoId: string; durationSeconds: number | null; privacyStatus: string | null }) {
  return timeline.productionId === productionId && timeline.videoId === video.videoId && video.privacyStatus === "public" && video.durationSeconds !== null && Number.isFinite(video.durationSeconds) && video.durationSeconds > 0 && Math.abs(video.durationSeconds - timeline.durationSeconds) <= 1;
}
export function resolveRetentionInterval(ratio: number, duration: number, shots: PublishedTimeline["shots"]) {
  if (!Number.isFinite(ratio) || ratio <= 0 || ratio > 1 || Math.abs(ratio * 100 - Math.round(ratio * 100)) > 0.00001 || !Number.isFinite(duration) || duration <= 0) return null;
  const bucket = Math.round(ratio * 100), start = (bucket - 1) * duration / 100, end = bucket * duration / 100;
  const matches = shots.filter(shot => shot.start < end && shot.end > start);
  return { start, end, shots: matches, primary: matches.find(shot => shot.start < end && shot.end >= end) ?? null };
}
export function resolveShotAt(seconds: number, shots: PublishedTimeline["shots"], duration: number) {
  if (!Number.isFinite(seconds) || seconds < 0 || seconds > duration) return null;
  return shots.find(shot => shot.start <= seconds && seconds < shot.end) ?? (seconds === duration ? shots.find(shot => shot.end === duration) : undefined) ?? null;
}
