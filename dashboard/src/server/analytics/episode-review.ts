import type { timedSamples } from "./episodes";

type Point = ReturnType<typeof timedSamples>["points"][number];

const checkpoints = [
  { id: "opening", title: "Review the opening", question: "What can the viewer understand about the setup at this point?" },
  { id: "midpoint", title: "Review the midpoint", question: "What new information or action moves the story forward in this scene?" },
] as const;

export function reviewCheckpoints(points: Point[], duration: number) {
  if (!Number.isFinite(duration) || duration < 30 || points.length < 3 ||
      points.some((point, index) => index > 0 && point.elapsedRatio <= points[index - 1].elapsedRatio)) return [];

  // YouTube's elapsed-time buckets are spaced one percentage point apart.
  const oneBucket = 0.010000001;
  const used = new Set<number>();
  return checkpoints.flatMap((checkpoint) => {
    const target = checkpoint.id === "opening" ? 30 / duration : 0.5;
    let nearest = 0;
    for (let index = 1; index < points.length; index++) {
      if (Math.abs(points[index].elapsedRatio - target) < Math.abs(points[nearest].elapsedRatio - target)) nearest = index;
    }
    const point = points[nearest];
    const before = points[nearest - 1];
    const after = points[nearest + 1];
    const playbackSecond = Math.round(point.seconds);
    if (!before || !after || used.has(playbackSecond) ||
        Math.abs(point.elapsedRatio - target) > oneBucket ||
        point.elapsedRatio - before.elapsedRatio > oneBucket || after.elapsedRatio - point.elapsedRatio > oneBucket) return [];

    used.add(playbackSecond);
    return [{ ...checkpoint, point }];
  });
}
