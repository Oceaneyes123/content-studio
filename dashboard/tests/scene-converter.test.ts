import { describe, expect, it } from "vitest";
import { convertReviewTimeline } from "../../channels/unwritten-stories/scripts/export-review-timeline.mjs";
import { publishedTimelineSchema } from "../src/server/analytics/scene-timeline";
import funeral from "./fixtures/funeral-estimated-negative.json";
const timing = { schemaVersion: 1, timingBasis: "published-cut", productionId: "p1", videoId: "episode0001", revision: "cut1", durationSeconds: 10, source: { timingRevision: "t1", cameraRevision: "c1" }, stages: [{ id: "stage", start: 0, end: 10 }], shots: [{ id: "s1", sceneId: "scene", stageId: "stage", start: 0, end: 10, text: "Synthetic text" }] };
const audit = { schemaVersion: 1, cutRevision: "cut1", timingRevision: "t1", cameraRevision: "c1", durationSeconds: 10, observed: [{ shot: "s1", stageId: "stage", t: 5, recipe: "wide", set: 0 }], coverage: [{ shot: "s1", recipe: "wide", reason: "Synthetic" }] };
describe("timeline converter", () => {
  it("accepts matching final-cut observations", () => expect(publishedTimelineSchema.safeParse(convertReviewTimeline(timing,audit)).success).toBe(true));
  it("rejects estimated Funeral timing and a mismatched duration", () => { const estimated={...timing,timingBasis:funeral.timingBasis,sourceDescription:funeral.sourceDescription,durationSeconds:funeral.estimatedDurationSeconds}; expect(() => convertReviewTimeline(estimated,{...audit,durationSeconds:funeral.narrationAlignedDurationSeconds})).toThrow(); expect(() => convertReviewTimeline({...estimated,timingBasis:"published-cut"},{...audit,durationSeconds:funeral.estimatedDurationSeconds})).toThrow(); });
  it("rejects stale revisions and incorrect midpoints", () => { expect(() => convertReviewTimeline(timing,{...audit,timingRevision:"stale"})).toThrow(); expect(() => convertReviewTimeline(timing,{...audit,observed:[{...audit.observed[0],t:4}]})).toThrow(); });
});
