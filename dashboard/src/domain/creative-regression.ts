import { z } from "zod";
import { feedbackChannelId, type CreativeFeedback } from "./creative-taste";

const tuple3 = z.tuple([z.number().finite(), z.number().finite(), z.number().finite()]);
const tuple4 = z.tuple([z.number().finite(), z.number().finite(), z.number().finite(), z.number().finite()]);
const sample = z.object({
  time: z.number().finite().nonnegative(),
  position: tuple3,
  quaternion: tuple4,
  fov: z.number().finite().positive().lt(180),
}).strict();
const shot = z.object({
  id: z.string().trim().min(1).max(120),
  start: z.number().finite().nonnegative(),
  end: z.number().finite().positive(),
  motionTag: z.enum(["LOCKED_EVIDENCE", "SHOCK_HOLD", "MOTIVATED_MOVE", "SUBTLE_DRIFT", "UNSPECIFIED"]),
  exceptionReason: z.string().trim().max(500).optional(),
  samples: z.array(sample).max(2000),
}).strict();
export const cameraTraceSchema = z.object({
  version: z.literal(1),
  channelId: feedbackChannelId,
  production: z.string().trim().min(1).max(200),
  shots: z.array(shot).min(1).max(500),
}).strict();
type Trace = z.infer<typeof cameraTraceSchema>;
type Sample = z.infer<typeof sample>;
type Shot = z.infer<typeof shot>;
export const cameraThresholds = {
  maximumStaticSeconds: 0.75,
  maxSampleGapSeconds: 0.15,
  positionUnitsPerSecond: 0.005,
  rotationDegreesPerSecond: 0.15,
  fovDegreesPerSecond: 0.15,
} as const;
export type RegressionFinding = { shotId: string; start: number; end: number; status: "PASS" | "WARN" | "REVIEW" | "UNVERIFIED"; reason: string; staticSeconds?: number };
export type RegressionResult = { channelId: string; production: string; status: "PASS" | "WARN" | "REVIEW" | "NOT_CONFIGURED"; ruleIds: string[]; findings: RegressionFinding[] };

function rotationDistance(a: Sample["quaternion"], b: Sample["quaternion"]) {
  const dot = Math.abs(a.reduce((sum, value, i) => sum + value * b[i], 0) / (Math.hypot(...a) * Math.hypot(...b)));
  return 2 * Math.acos(Math.min(1, dot)) * 180 / Math.PI;
}

function evaluateShot(s: Shot): RegressionFinding {
  const base = { shotId: s.id, start: s.start, end: s.end };
  const duration = s.end - s.start;
  const tolerance = 0.001;
  if (duration <= 0 || s.samples.length < 2 || Math.abs(s.samples[0].time) > tolerance ||
      Math.abs(s.samples.at(-1)!.time - duration) > tolerance ||
      s.samples.some((p, i) => Math.abs(Math.hypot(...p.quaternion) - 1) > 0.01 ||
        p.time > duration + tolerance ||
        (i > 0 && (p.time <= s.samples[i - 1].time || p.time - s.samples[i - 1].time > cameraThresholds.maxSampleGapSeconds + tolerance)))) {
    return { ...base, status: "UNVERIFIED", reason: "Missing or invalid pose samples; require ordered, normalized samples covering the shot at least every 0.15s." };
  }
  if (s.motionTag === "LOCKED_EVIDENCE" || s.motionTag === "SHOCK_HOLD") {
    return { ...base, status: "REVIEW", reason: s.exceptionReason ? `Deliberate ${s.motionTag}: ${s.exceptionReason}` : `Deliberate ${s.motionTag} without a reason; confirm the exception with the owner.` };
  }
  let still = 0, longest = 0, worstStart = 0, worstEnd = 0;
  for (let i = 1; i < s.samples.length; i++) {
    const a = s.samples[i - 1], b = s.samples[i], dt = b.time - a.time;
    const travel = Math.hypot(...a.position.map((v, j) => b.position[j] - v)) / dt;
    const rotation = rotationDistance(a.quaternion, b.quaternion) / dt;
    const zoom = Math.abs(b.fov - a.fov) / dt;
    if (travel <= cameraThresholds.positionUnitsPerSecond && rotation <= cameraThresholds.rotationDegreesPerSecond && zoom <= cameraThresholds.fovDegreesPerSecond) {
      still += dt;
      if (still > longest) { longest = still; worstStart = s.start + b.time - still; worstEnd = s.start + b.time; }
    } else still = 0;
  }
  if (longest + 1e-6 >= cameraThresholds.maximumStaticSeconds) return { ...base, status: "WARN", staticSeconds: Number(longest.toFixed(3)), reason: `Camera nearly static for ${longest.toFixed(2)}s at ${worstStart.toFixed(2)}–${worstEnd.toFixed(2)}s. Review movement or mark a justified hold.` };
  if (s.motionTag === "UNSPECIFIED") return { ...base, status: "REVIEW", reason: "Motion meets this threshold but the shot lacks a storyboard motion tag." };
  return { ...base, status: "PASS", staticSeconds: Number(longest.toFixed(3)), reason: "No sustained near-static interval at the configured threshold." };
}
export function evaluateCreativeRegression(channelId: string, cards: readonly CreativeFeedback[], trace: Trace): RegressionResult {
  if (trace.channelId !== channelId) throw new Error("Camera trace belongs to a different channel.");
  if (new Set(trace.shots.map(s => s.id)).size !== trace.shots.length) throw new Error("Camera trace has duplicate shot IDs.");
  const ruleIds = cards.filter(c => c.channelId === channelId && !c.archivedAt && c.category === "Camera" && c.regressionCheck === "CONTINUOUS_CAMERA").map(c => c.id);
  const base = { channelId, production: trace.production, ruleIds };
  if (!ruleIds.length) return { ...base, status: "NOT_CONFIGURED", findings: [] };
  const findings = trace.shots.map(evaluateShot);
  const status = findings.some(f => f.status === "WARN") ? "WARN" : findings.some(f => f.status !== "PASS") ? "REVIEW" : "PASS";
  return { ...base, status, findings };
}
