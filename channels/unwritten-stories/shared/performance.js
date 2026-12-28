import * as T from "three";
import { reach } from "./interaction-ik.js";
export const V = (...a) => new T.Vector3(...a),
  world = (o) => o.getWorldPosition(V());
export const ease = (t, a, b) => T.MathUtils.smoothstep(t, a, b);
export const pulse = (t, a, b, c, d) => ease(t, a, b) - ease(t, c, d);
export function joint(parent, x = 0, y = 0, z = 0) {
  const o = new T.Group();
  parent.add(o);
  o.position.set(x, y, z);
  return o;
}
export function solve(chain, target, pole, rotation = new T.Quaternion()) {
  const error = reach(chain, target, pole);
  const end = chain.hand;
  end.quaternion.copy(
    end.parent
      .getWorldQuaternion(new T.Quaternion())
      .invert()
      .multiply(rotation),
  );
  return error;
}
export function expressionAt(
  t,
  { blinks = [], words = [], visemes = [], phase = 0, still = 0 } = {},
) {
  const blink = Math.max(
    0,
    ...blinks.map((b, i) =>
      pulse(t, b - 0.075, b, b + 0.02, b + 0.105 + (i % 3) * 0.018),
    ),
  );
  const syllable = words.find((w) => w.start <= t && t < w.end);
  const v = visemes.find((w) => w.start <= t && t < w.end);
  const energy = syllable
    ? Math.sin(
        (Math.PI * (t - syllable.start)) / (syllable.end - syllable.start),
      )
    : 0;
  return {
    blink,
    breath: (1 - still) * Math.sin(t * 2.4 + phase),
    jaw: v?.jaw ?? energy * 0.65,
    round: v?.round ?? 0,
  };
}
// Footprints are in world space. The support stays at its last landing.
export function footprint(steps, t, initial, height = 0.095) {
  let from = initial;
  for (const { start, end, to } of steps) {
    if (t < start) break;
    if (t < end) {
      const u = (t - start) / (end - start),
        arc = Math.sin(Math.PI * u);
      const point = from.clone().lerp(to, ease(u, 0, 1));
      point.y += height * arc;
      return { point, pitch: 0.28 * Math.sin(2 * Math.PI * u), support: false };
    }
    from = to;
  }
  return { point: from.clone(), pitch: 0, support: true };
}
export const gaits = {
  cautious: [0.24, 0.64, 0.064],
  walk: [0.36, 0.48, 0.093],
  hurried: [0.42, 0.36, 0.126],
  exhausted: [0.27, 0.68, 0.05],
  frightened: [0.39, 0.32, 0.12],
};
export function stride(t, style = "walk", count = 6) {
  const [length, period, height] = gaits[style];
  const steps = [[], []];
  for (let i = 0; i <= count; i++) {
    const side = i % 2;
    steps[side].push({
      start: i * period,
      end: (i + 0.92) * period,
      to: V(side ? 0.109 : -0.109, 0.088, Math.min(i + 1, count) * length),
    });
  }
  const d = Math.max(0, Math.min(t / period, count + 1));
  const travel =
    d < 1
      ? 0.5 * d * d
      : d > count
        ? count - 0.5 * (count + 1 - d) ** 2
        : d - 0.5;
  return {
    feet: steps.map((a, i) =>
      footprint(a, t, V(i ? 0.109 : -0.109, 0.088, 0), height),
    ),
    z: length * travel,
    phase: Math.PI * d,
  };
}
export function grip(hand, curl, point = false) {
  for (const [i, chain] of hand.fingers.entries()) {
    const weight = point && i === 0 ? 0 : curl;
    chain.forEach(
      (node, j) => (node.rotation.z = weight * [0.95, 1.12, 0.82][j]),
    );
  }
  hand.thumb.rotation.z = 0.75 * (1 - curl);
}
export function socket(object, x, y, z) {
  return object.localToWorld(V(x, y, z));
}
export function actorSeed(id, x = 0, z = 0) {
  const key = `${id}|${Number(x).toFixed(3)}|${Number(z).toFixed(3)}`;
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 0x100000000;
}
export function gripSocket(
  propMesh,
  localPos,
  normalOffset = 0,
  wristEuler = null,
  localNormal = V(0, 0, 1),
) {
  propMesh.updateMatrixWorld(true);
  const pos = localPos instanceof T.Vector3 ? localPos.clone() : V(...localPos);
  const norm = (
    localNormal instanceof T.Vector3 ? localNormal.clone() : V(...localNormal)
  ).normalize();
  const worldQ = propMesh.getWorldQuaternion(new T.Quaternion());
  const worldPos = propMesh.localToWorld(pos);
  const worldNormal = norm.applyQuaternion(worldQ).normalize();
  const position = worldPos.addScaledVector(worldNormal, normalOffset);
  const quaternion = worldQ.clone();
  if (wristEuler) {
    const euler =
      wristEuler instanceof T.Euler
        ? wristEuler
        : new T.Euler(...wristEuler);
    quaternion.multiply(new T.Quaternion().setFromEuler(euler));
  }
  return { position, normal: worldNormal, quaternion };
}
