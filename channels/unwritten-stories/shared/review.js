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
