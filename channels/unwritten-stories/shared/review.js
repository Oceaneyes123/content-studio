import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { ordered } from "./events.js";

function requirePass(ok, message) {
  if (!ok) throw Error(message);
}
export function verifyTiming(timing, script, wav, ranges) {
  for (const [file, key] of [
    [script, "script"],
    [wav, "audio"],
  ]) {
    const hash = createHash("sha256").update(readFileSync(file)).digest("hex");
    requirePass(hash === timing[key + "_sha256"], key + " hash mismatch");
  }
  requirePass(
    !timing.mismatches.length && !timing.word_timing_issues.length,
    "Review flagged timing",
  );
  let next = 0;
  for (const [start, end] of ranges) {
    requirePass(
      start === next && end > start,
      "Board coverage gap or duplication",
    );
    next = end;
  }
  requirePass(next === timing.words.length, "Missing narration");
}
export function verifyShots(shots, duration) {
  ordered(shots);
  requirePass(
    shots[0]?.start === 0 && shots.at(-1).start < duration,
    "Shot outside picture",
  );
}
export function verifySample({
  contacts = [],
  plants = [],
  collisions = [],
  props = [],
  reveals = [],
  audio = [],
  fps = 30,
  time,
}) {
  for (const [a, b, tolerance] of [...contacts, ...plants])
    requirePass(a.distanceTo(b) <= tolerance, "Contact or planted foot moved");
  for (const [a, b] of collisions)
    requirePass(!a.intersectsBox(b), "Collision");
  requirePass(
    new Set(props.map((p) => p.id)).size === props.length &&
      props.every((p) => p.owner === p.expected),
    "Prop ownership",
  );
  for (const [shown, allowed] of reveals)
    requirePass(!shown || time >= allowed, "Early reveal");
  for (const [actual, event, offset = 0] of audio)
    requirePass(
      Math.abs(actual - event - offset) <= 1 / fps + 1e-9,
      "Cue sync",
    );
}
export function verifyCards(cards, words, width, measure) {
  ordered(cards);
  let end = 0;
  for (const card of cards) {
    requirePass(
      card.start >= end && card.end > card.start && measure(card.text) <= width,
      "Caption overlap or overflow",
    );
    end = card.end;
  }
  requirePass(
    cards.map((c) => c.text).join(" ") === words.map((w) => w.word).join(" "),
    "Caption text mismatch",
  );
}
function dist3(a, b) {
  const ax = Array.isArray(a) ? a[0] : a.x;
  const ay = Array.isArray(a) ? a[1] : a.y;
  const az = Array.isArray(a) ? a[2] : a.z;
  const bx = Array.isArray(b) ? b[0] : b.x;
  const by = Array.isArray(b) ? b[1] : b.y;
  const bz = Array.isArray(b) ? b[2] : b.z;
  return Math.hypot(ax - bx, ay - by, az - bz);
}
export function verifyMotionWindow(
  samples,
  {
    maxFootSlipPerFrame = 0.01,
    maxHipPopPerFrame = 0.03,
    lockedCamera = false,
    cameraTolerance = 1e-4,
  } = {},
) {
  let maxFootSlip = 0;
  let maxHipDelta = 0;
  let maxCameraDrift = 0;
  if (!samples.length) return { ok: true, maxFootSlip, maxHipDelta, maxCameraDrift };
  const first = samples[0];
  for (let i = 1; i < samples.length; i++) {
    const prev = samples[i - 1];
    const cur = samples[i];
    if (prev.feet && cur.feet) {
      for (let f = 0; f < Math.min(prev.feet.length, cur.feet.length); f++) {
        if (prev.feet[f].support && cur.feet[f].support) {
          const slip = dist3(prev.feet[f].point, cur.feet[f].point);
          if (slip > maxFootSlip) maxFootSlip = slip;
          requirePass(
            slip <= maxFootSlipPerFrame,
            `Planted foot slip ${slip.toFixed(4)} > ${maxFootSlipPerFrame}`,
          );
        }
      }
    }
    if (prev.hipY != null && cur.hipY != null) {
      const delta = Math.abs(cur.hipY - prev.hipY);
      if (delta > maxHipDelta) maxHipDelta = delta;
      requirePass(
        delta <= maxHipPopPerFrame,
        `Hip pop ${delta.toFixed(4)} > ${maxHipPopPerFrame}`,
      );
    }
    if (lockedCamera) {
      if (first.cameraPos && cur.cameraPos) {
        const drift = dist3(first.cameraPos, cur.cameraPos);
        if (drift > maxCameraDrift) maxCameraDrift = drift;
        requirePass(
          drift <= cameraTolerance,
          `Locked camera drift ${drift.toFixed(5)} > ${cameraTolerance}`,
        );
      }
      if (first.cameraTarget && cur.cameraTarget) {
        const drift = dist3(first.cameraTarget, cur.cameraTarget);
        if (drift > maxCameraDrift) maxCameraDrift = drift;
        requirePass(
          drift <= cameraTolerance,
          `Locked camera target drift ${drift.toFixed(5)} > ${cameraTolerance}`,
        );
      }
    }
  }
  return { ok: true, maxFootSlip, maxHipDelta, maxCameraDrift };
}
