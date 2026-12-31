import { describe, expect, it } from "vitest";
import { cameraTraceSchema, evaluateCreativeRegression } from "../src/domain/creative-regression";
import { creativeFeedbackSchema } from "../src/domain/creative-taste";

const rule = creativeFeedbackSchema.parse({
  id: "camera-rule", channelId: "unwritten-stories", category: "Camera", decision: "REJECTED",
  title: "No static camera", reason: "Feels frozen", guidance: "Keep moving", regressionCheck: "CONTINUOUS_CAMERA",
  createdAt: "2026-12-31T00:00:00.000Z", updatedAt: "2026-12-31T00:00:00.000Z", archivedAt: null,
});
const pose = (time: number, x = 0, theta = 0, fov = 40) => ({ time, position: [x, 0, 4], quaternion: [0, Math.sin(theta / 2), 0, Math.cos(theta / 2)], fov });
const shots = (fn: (t: number) => ReturnType<typeof pose>, motionTag = "MOTIVATED_MOVE") => ({
  id: "shot-1", start: 10, end: 12, motionTag, samples: Array.from({ length: 17 }, (_, i) => fn(i / 8)),
});
const trace = (s: ReturnType<typeof shots>) => cameraTraceSchema.parse({ version: 1, channelId: rule.channelId, production: "fictional fixture", shots: [s] });
const run = (s: ReturnType<typeof shots>) => evaluateCreativeRegression(rule.channelId, [rule], trace(s));
describe("Creative camera regression check", () => {
  it("flags sustained stationary intervals, including after an initial move", () => {
    const result = run(shots(t => pose(t, Math.min(t, 0.5))));
    expect(result.status).toBe("WARN"); expect(result.ruleIds).toEqual(["camera-rule"]);
    expect(result.findings[0].staticSeconds).toBe(1.5);
    expect(result.findings[0].reason).toContain("10.50–12.00s");
  });
  it("accepts continuous translation, rotation or zoom", () => {
    expect(run(shots(t => pose(t, t * 0.2))).status).toBe("PASS");
    expect(run(shots(t => pose(t, 0, t * 0.1))).status).toBe("PASS");
    expect(run(shots(t => pose(t, 0, 0, 40 + t))).status).toBe("PASS");
  });
  it("treats planned holds as review exceptions rather than passes or warnings", () => {
    const result = run({ ...shots(t => pose(t), "LOCKED_EVIDENCE"), exceptionReason: "Compare clue" } as ReturnType<typeof shots>);
    expect(result.status).toBe("REVIEW"); expect(result.findings[0].reason).toContain("Compare clue");
    expect(run(shots(t => pose(t), "SHOCK_HOLD")).status).toBe("REVIEW");
    expect(run(shots(t => pose(t, t), "UNSPECIFIED")).status).toBe("REVIEW");
  });
  it("does not pass incomplete or malformed measured evidence", () => {
    expect(run({ ...shots(t => pose(t)), samples: [pose(0), pose(2)] }).findings[0].status).toBe("UNVERIFIED");
    expect(run({ ...shots(t => pose(t)), samples: [] }).status).toBe("REVIEW");
    const invalid = shots(t => ({ ...pose(t), quaternion: [0, 0, 0, 0] }));
    expect(run(invalid).findings[0].status).toBe("UNVERIFIED");
  });
  it("only checks configured, active, channel-scoped Camera preferences", () => {
    const report = trace(shots(t => pose(t)));
    for (const card of [{ ...rule, archivedAt: rule.createdAt }, { ...rule, regressionCheck: undefined }, { ...rule, channelId: "bakit-nga-ba" }, { ...rule, category: "Animation" as const }]) {
      expect(evaluateCreativeRegression(rule.channelId, [card], report).status).toBe("NOT_CONFIGURED");
    }
    expect(() => evaluateCreativeRegression("bakit-nga-ba", [rule], report)).toThrow("different channel");
    expect(() => evaluateCreativeRegression(rule.channelId, [rule], { ...report, shots: [report.shots[0], report.shots[0]] })).toThrow("duplicate");
  });
});
