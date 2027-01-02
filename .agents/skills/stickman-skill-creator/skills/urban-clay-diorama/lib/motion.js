/**
 * Urban Clay Diorama — Deterministic Motion, Posture & Narrative Acting Library.
 * All functions are pure and seek-safe (driven purely by absolute `t` / normalized `p`,
 * zero `dt` state, zero `Math.random()`).
 */

export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const clamp01 = (v) => clamp(v, 0, 1);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (v) => {
  const x = clamp01(v);
  return x * x * (3 - 2 * x);
};
export const easeInOut = (v) => {
  const x = clamp01(v);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
};
export const easeOutBack = (v, overshoot = 1.35) => {
  const x = clamp01(v) - 1;
  return 1 + (overshoot + 1) * x * x * x + overshoot * x * x;
};
export const easeInOutCubic = (v) => {
  const x = clamp01(v);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

/**
 * Continuous stillness gating (0 = completely frozen hold, 1 = full alive idle motion).
 */
export function stillnessGate(lockedOrWeight, p = 0, { fade = 0.18 } = {}) {
  if (typeof lockedOrWeight === 'boolean') return lockedOrWeight ? 0 : 1;
  const target = clamp01(lockedOrWeight);
  if (fade <= 0) return target;
  return lerp(target, 1, 0);
}

const VEC3_KEYS = [
  'hipsRot',
  'spineRot',
  'chestRot',
  'neckRot',
  'headRot',
  'leftShoulder',
  'leftElbow',
  'leftWrist',
  'rightShoulder',
  'rightElbow',
  'rightWrist',
  'leftHip',
  'leftKnee',
  'leftAnkle',
  'rightHip',
  'rightKnee',
  'rightAnkle',
];

function lerpVec3(a, b, k) {
  return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
}

export function getRestPose(char) {
  const stoop = char?.spec?.stoop ?? 0;
  return {
    hipY: char ? char.hipHeight : 0.748,
    hipsRot: [0, 0, 0],
    spineRot: [0, 0, 0],
    chestRot: [stoop, 0, 0],
    neckRot: [0, 0, 0],
    headRot: [0, 0, 0],
    leftShoulder: [0.04, 0, -0.14],
    leftElbow: [-0.14, 0, 0],
    leftWrist: [0, 0, 0],
    rightShoulder: [0.04, 0, 0.14],
    rightElbow: [-0.14, 0, 0],
    rightWrist: [0, 0, 0],
    leftGrip: 'relaxed',
    rightGrip: 'relaxed',
    leftHip: [0, 0, 0],
    leftKnee: [0, 0, 0],
    leftAnkle: [0, 0, 0],
    rightHip: [0, 0, 0],
    rightKnee: [0, 0, 0],
    rightAnkle: [0, 0, 0],
  };
}

/**
 * Blend two pose dicts smoothly. Preserves discrete grip names at k = 0.5.
 */
export function blendPose(poseA = {}, poseB = {}, alpha = 0, basePose = null) {
  const k = clamp(alpha, -0.15, 1.15);
  const kc = clamp01(alpha);
  const out = {};
  const keys = new Set([...Object.keys(poseA), ...Object.keys(poseB)]);

  for (const key of keys) {
    if (key === 'hipY') {
      const a = poseA.hipY ?? basePose?.hipY ?? 0.748;
      const b = poseB.hipY ?? basePose?.hipY ?? 0.748;
      out.hipY = lerp(a, b, k);
    } else if (VEC3_KEYS.includes(key)) {
      const def = basePose?.[key] ?? [0, 0, 0];
      const a = poseA[key] ?? def;
      const b = poseB[key] ?? def;
      out[key] = lerpVec3(a, b, k);
    } else if (key === 'leftGrip' || key === 'rightGrip') {
      out[key] = kc < 0.5 ? (poseA[key] ?? poseB[key]) : (poseB[key] ?? poseA[key]);
    }
  }
  return out;
}

/**
 * Evaluate a deterministic pose timeline of `{ t, pose, ease? }` keyframes.
 */
export function evaluatePoseTimeline(keyframes, t = 0, basePose = null) {
  if (!Array.isArray(keyframes) || keyframes.length === 0) return basePose || {};
  if (t <= keyframes[0].t) return { ...(basePose || {}), ...(keyframes[0].pose || {}) };

  for (let i = 0; i < keyframes.length - 1; i++) {
    const cur = keyframes[i];
    const nxt = keyframes[i + 1];
    if (t >= cur.t && t <= nxt.t) {
      const span = Math.max(0.0001, nxt.t - cur.t);
      const u = clamp01((t - cur.t) / span);
      const mode = nxt.ease || cur.ease || 'smooth';
      const k =
        mode === 'linear'
          ? u
          : mode === 'step'
            ? u >= 1
              ? 1
              : 0
            : mode === 'inOut'
              ? easeInOutCubic(u)
              : mode === 'outBack'
                ? easeOutBack(u)
                : smoothstep(u);
      const mergedA = { ...(basePose || {}), ...(cur.pose || {}) };
      const mergedB = { ...(basePose || {}), ...(nxt.pose || {}) };
      return blendPose(mergedA, mergedB, k, basePose);
    }
  }
  return { ...(basePose || {}), ...(keyframes[keyframes.length - 1].pose || {}) };
}

/**
 * Applies subtle idle breathing/sway scaled smoothly by `stillness` (0..1).
 */
export function applyPoseWithStillness(char, pose, t = 0, { stillness = 1, seed = 0 } = {}) {
  const s = clamp01(stillness);
  const breath = s * Math.sin(t * 1.95 + seed * 0.73) * 0.022;
  const sway = s * Math.sin(t * 1.08 + seed * 0.41) * 0.015;
  const rest = getRestPose(char);
  const merged = { ...rest, ...pose };
  const cRot = merged.chestRot || [0, 0, 0];
  const hRot = merged.headRot || [0, 0, 0];
  merged.chestRot = [cRot[0] + breath, cRot[1], cRot[2] + sway * 0.7];
  merged.headRot = [hRot[0] + breath * 0.45, hRot[1], hRot[2] + sway * 0.4];
  char.setPose(merged);
  return merged;
}

/**
 * Reset character root & all FK joints cleanly before composing a shot.
 */
export function resetCharacter(char, t = 0, { stillness = 1 } = {}) {
  char.root.visible = false;
  char.root.position.set(0, 0, 0);
  char.root.rotation.order = 'YXZ';
  char.root.rotation.set(0, 0, 0);
  if (char.shadowDisc) char.shadowDisc.visible = true;
  if (typeof char.setFootwearVisible === 'function') char.setFootwearVisible(true);
  char.setPose(getRestPose(char));
  char.applyExpression('neutral', stillness > 0 ? t : 0, {
    autoBlink: stillness > 0.1,
    stillness,
  });
}

/**
 * 2-bone analytical arm IK solver (engine-agnostic, works via THREE constructors on node.position).
 */
export function solveTwoBoneArmIK(armJoints, targetWorld, poleDir = null) {
  const { shoulder, elbow, hand } = armJoints;
  const Vec3 = shoulder.position.constructor;
  const pole = poleDir ? poleDir.clone() : new Vec3(0, -1, 0);
  const a = elbow.position.length();
  const b = hand.position.length();
  const o = shoulder.getWorldPosition(new Vec3());
  const dir = targetWorld.clone().sub(o);
  const distance = dir.length();
  const d = Math.min(a + b - 0.0005, Math.max(0.00001, Math.abs(a - b) + 0.0005, distance));
  if (distance < 1e-6) dir.set(0, -1, 0);
  else dir.normalize();

  const side = pole.clone().addScaledVector(dir, -pole.dot(dir));
  if (side.lengthSq() < 1e-9) {
    side.crossVectors(dir, new Vec3(Math.abs(dir.x) < 0.9 ? 1 : 0, Math.abs(dir.x) < 0.9 ? 0 : 1, 0));
  }
  side.normalize();

  const x = (a * a - b * b + d * d) / (2 * d);
  const y = Math.sqrt(Math.max(0, a * a - x * x));
  const joint = o.clone().addScaledVector(dir, x).addScaledVector(side, y);

  function aim(node, end, point) {
    const local = node.parent.worldToLocal(point.clone()).sub(node.position).normalize();
    node.quaternion.setFromUnitVectors(end.position.clone().normalize(), local);
  }
  aim(shoulder, elbow, joint);
  shoulder.updateMatrixWorld(true);
  aim(elbow, hand, o.clone().addScaledVector(dir, d));
  elbow.updateMatrixWorld(true);
  return hand.getWorldPosition(new Vec3()).distanceTo(targetWorld);
}

/**
 * Distance-coupled walk cycle with planted stance foot, knee lift, heel-strike/toe-off,
 * pelvic bob & twist, chest counter-twist, and smooth walk-to-stand blend.
 */
export function evaluateWalk(
  char,
  {
    from = [0, 0, 0],
    to = [1, 0, 0],
    p = 0,
    t = 0,
    strideLen = 0.56,
    cautious = false,
    baseYaw = null,
    blendWindow = 0.16,
  } = {}
) {
  const k = clamp01(p);
  const x = lerp(from[0], to[0], k);
  const y = lerp(from[1] ?? 0, to[1] ?? 0, k);
  const z = lerp(from[2] ?? 0, to[2] ?? 0, k);
  const dx = to[0] - from[0];
  const dz = (to[2] ?? 0) - (from[2] ?? 0);
  const totalDist = Math.hypot(dx, dz);
  const yaw = baseYaw !== null ? baseYaw : totalDist > 0.001 ? Math.atan2(dx, dz) : 0;

  char.root.visible = true;
  char.root.position.set(x, y, z);
  char.root.rotation.order = 'YXZ';
  char.root.rotation.set(0, yaw, 0);

  const scale = char.root.scale.x * char.scaleFactor;
  const effectiveStride = Math.max(0.24, strideLen * scale);
  const traveled = totalDist * k;
  const phase = (traveled / effectiveStride) * Math.PI * 2;
  const amp = blendWindow > 0 ? Math.min(1, k / blendWindow, (1 - k) / blendWindow) : 1;
  const styleMul = cautious ? 0.68 : 1.0;

  const s = Math.sin(phase);
  const c = Math.cos(phase);
  const hipSwing = s * 0.52 * styleMul * amp;
  const leftKnee = (Math.max(0, -s) * 0.85 + Math.max(0, -c) * 0.18) * styleMul * amp;
  const rightKnee = (Math.max(0, s) * 0.85 + Math.max(0, c) * 0.18) * styleMul * amp;
  // Heel strike / toe-off ankle compensation keeps stance foot flat
  const leftAnkle = (c * 0.18 * (s < 0 ? 1 : 0.45) - hipSwing * 0.25) * styleMul * amp;
  const rightAnkle = (-c * 0.18 * (s > 0 ? 1 : 0.45) + hipSwing * 0.25) * styleMul * amp;

  const bob = Math.abs(Math.sin(phase)) * 0.028 * styleMul * amp;
  const pelvicTwist = s * 0.11 * styleMul * amp;
  const lean = (cautious ? 0.11 : 0.055) * amp;

  const pose = {
    ...getRestPose(char),
    hipY: char.hipHeight - bob,
    hipsRot: [0, pelvicTwist, c * 0.025 * amp],
    chestRot: [(char.spec?.stoop ?? 0) + lean, -pelvicTwist * 1.45, -c * 0.02 * amp],
    headRot: [-lean * 0.4, pelvicTwist * 0.35, 0],
    leftHip: [hipSwing, 0, 0],
    rightHip: [-hipSwing, 0, 0],
    leftKnee: [leftKnee, 0, 0],
    rightKnee: [rightKnee, 0, 0],
    leftAnkle: [leftAnkle, 0, 0],
    rightAnkle: [rightAnkle, 0, 0],
    leftShoulder: [-hipSwing * 0.82, 0, -0.14],
    rightShoulder: [hipSwing * 0.82, 0, 0.14],
    leftElbow: [-0.22 - Math.max(0, -hipSwing) * 0.45, 0, 0],
    rightElbow: [-0.22 - Math.max(0, hipSwing) * 0.45, 0, 0],
    leftGrip: 'relaxed',
    rightGrip: 'relaxed',
  };
  char.setPose(pose);
  void t;
  return { position: [x, y, z], yaw, phase, pose };
}

/**
 * Distance-coupled run cycle with forward torso lean, high knee drive, pumping bent elbows, and flight bob.
 */
export function evaluateRun(
  char,
  {
    from = [0, 0, 0],
    to = [2, 0, 0],
    p = 0,
    t = 0,
    strideLen = 0.72,
    baseYaw = null,
    blendWindow = 0.1,
    armOverride = null,
  } = {}
) {
  const k = clamp01(p);
  const x = lerp(from[0], to[0], k);
  const y = lerp(from[1] ?? 0, to[1] ?? 0, k);
  const z = lerp(from[2] ?? 0, to[2] ?? 0, k);
  const dx = to[0] - from[0];
  const dz = (to[2] ?? 0) - (from[2] ?? 0);
  const totalDist = Math.hypot(dx, dz);
  const yaw = baseYaw !== null ? baseYaw : totalDist > 0.001 ? Math.atan2(dx, dz) : 0;

  char.root.visible = true;
  char.root.position.set(x, y, z);
  char.root.rotation.order = 'YXZ';
  char.root.rotation.set(0, yaw, 0);

  const scale = char.root.scale.x * char.scaleFactor;
  const effectiveStride = Math.max(0.32, strideLen * scale);
  const phase = ((totalDist * k) / effectiveStride) * Math.PI * 2;
  const amp = blendWindow > 0 ? Math.min(1, k / blendWindow, (1 - k) / blendWindow) : 1;

  const s = Math.sin(phase);
  const flightBob = Math.sin(phase * 2 - Math.PI * 0.35) * 0.036 * amp;
  const hipSwing = s * 0.88 * amp;
  const leftKnee = (0.34 + Math.max(0, -s) * 1.15) * amp;
  const rightKnee = (0.34 + Math.max(0, s) * 1.15) * amp;
  const twist = s * 0.16 * amp;

  const pose = {
    ...getRestPose(char),
    hipY: char.hipHeight + flightBob,
    hipsRot: [0.06 * amp, twist, 0],
    chestRot: [0.22 * amp, -twist * 1.5, 0],
    headRot: [-0.14 * amp, twist * 0.5, 0],
    leftHip: [hipSwing, 0, 0],
    rightHip: [-hipSwing, 0, 0],
    leftKnee: [leftKnee, 0, 0],
    rightKnee: [rightKnee, 0, 0],
    leftAnkle: [-s * 0.35 * amp, 0, 0],
    rightAnkle: [s * 0.35 * amp, 0, 0],
    leftShoulder: [-hipSwing * 0.92 - 0.18 * amp, 0, -0.18],
    rightShoulder: [hipSwing * 0.92 - 0.18 * amp, 0, 0.18],
    leftElbow: [-1.18 * amp - 0.15, 0, 0],
    rightElbow: [-1.18 * amp - 0.15, 0, 0],
    leftGrip: 'fist',
    rightGrip: 'fist',
  };
  if (armOverride) Object.assign(pose, armOverride);
  char.setPose(pose);
  void t;
  return { position: [x, y, z], yaw, phase, pose };
}

/**
 * Staggered lead turn: eyes (t0) -> head (+0.08s) -> chest (+0.16s) -> hips/root (+0.24s).
 */
export function turnToFace(char, fromYaw, toYaw, p, { duration = 0.55 } = {}) {
  const elapsed = clamp01(p) * duration;
  const delta = Math.atan2(Math.sin(toYaw - fromYaw), Math.cos(toYaw - fromYaw));

  const eyeLead = smoothstep(elapsed / 0.12);
  const headLead = smoothstep((elapsed - 0.08) / 0.18);
  const chestLead = smoothstep((elapsed - 0.16) / 0.2);
  const hipLead = smoothstep((elapsed - 0.24) / 0.28);

  const rootYaw = fromYaw + delta * hipLead;
  const chestYaw = delta * (chestLead - hipLead);
  const headYaw = delta * (headLead - chestLead);
  const lookX = clamp(Math.sin(delta * (eyeLead - headLead)) * 2.2, -1, 1);

  char.root.rotation.order = 'YXZ';
  char.root.rotation.y = rootYaw;
  char.joints.chest.rotation.y = chestYaw;
  char.joints.headGroup.rotation.y = headYaw;

  return { lookX, yaw: rootYaw, chestYaw, headYaw };
}

/**
 * Seated posture aligned to chair/bed edge seatY with grounded feet.
 */
export function sitPose(char, seatY = 0.5, style = 'relaxed') {
  const d = char.dimensions;
  const scale = char.root.scale.x;
  const hipTargetWorld = seatY + 0.068 * char.scaleFactor * scale;
  const hipY = hipTargetWorld / scale;

  // Compute leg bend so feet sit cleanly on floor (y = 0)
  const drop = Math.max(0.18, hipTargetWorld / scale - d.footH);
  const kneeDown = clamp((drop - d.shinLen) / d.thighLen, -0.25, 0.72);
  const thighPitch = -(Math.PI / 2 - Math.asin(kneeDown));
  const kneePitch = -thighPitch;
  const anklePitch = 0;

  const styles = {
    relaxed: { chest: [0.06, 0, 0], head: [0.04, 0, 0], lSh: [-0.36, 0, -0.14], rSh: [-0.36, 0, 0.14], lEl: [-0.72, 0, 0], rEl: [-0.72, 0, 0] },
    forward: { chest: [0.24, 0, 0], head: [-0.08, 0, 0], lSh: [-0.55, 0, -0.16], rSh: [-0.55, 0, 0.16], lEl: [-0.88, 0, 0], rEl: [-0.88, 0, 0] },
    bedside: { chest: [0.32, 0, 0], head: [0.12, 0, 0], lSh: [-0.52, 0, -0.14], rSh: [-0.62, 0, 0.16], lEl: [-0.68, 0, 0], rEl: [-0.64, 0, 0] },
    edge: { chest: [0.12, 0, 0], head: [0.05, 0, 0], lSh: [-0.28, 0, -0.16], rSh: [-0.28, 0, 0.16], lEl: [-0.58, 0, 0], rEl: [-0.58, 0, 0] },
  };
  const st = styles[style] || styles.relaxed;

  return {
    ...getRestPose(char),
    hipY,
    hipsRot: [0, 0, 0],
    spineRot: [0.02, 0, 0],
    chestRot: st.chest,
    headRot: st.head,
    leftHip: [thighPitch, 0, -0.05],
    rightHip: [thighPitch, 0, 0.05],
    leftKnee: [kneePitch, 0, 0],
    rightKnee: [kneePitch, 0, 0],
    leftAnkle: [anklePitch, 0, 0],
    rightAnkle: [anklePitch, 0, 0],
    leftShoulder: st.lSh,
    rightShoulder: st.rSh,
    leftElbow: st.lEl,
    rightElbow: st.rEl,
    leftGrip: 'relaxed',
    rightGrip: 'relaxed',
  };
}

/**
 * Crouched posture (drawing on box, talking low, picking items off floor).
 */
export function crouchPose(char, depth = 1.0) {
  const k = clamp01(depth);
  return {
    ...getRestPose(char),
    hipY: lerp(char.hipHeight, char.hipHeight * 0.56, k),
    hipsRot: [0.12 * k, 0, 0],
    chestRot: [0.28 * k, 0, 0],
    headRot: [-0.14 * k, 0, 0],
    leftHip: [-1.18 * k, 0, -0.1],
    rightHip: [-1.18 * k, 0, 0.1],
    leftKnee: [1.62 * k, 0, 0],
    rightKnee: [1.62 * k, 0, 0],
    leftAnkle: [-0.46 * k, 0, 0],
    rightAnkle: [-0.46 * k, 0, 0],
    leftShoulder: [-0.52 * k, 0, -0.16],
    rightShoulder: [-0.58 * k, 0, 0.16],
    leftElbow: [-0.62 * k, 0, 0],
    rightElbow: [-0.68 * k, 0, 0],
  };
}

/**
 * One-knee kneeling posture (talking at child eye level, bedside, floor box).
 */
export function kneelPose(char, side = 'right') {
  const mirror = side === 'left';
  const fHip = -1.25;
  const fKnee = 1.28;
  const bHip = -0.08;
  const bKnee = 1.65;
  return {
    ...getRestPose(char),
    hipY: char.hipHeight * 0.59,
    chestRot: [0.14, 0, 0],
    headRot: [-0.08, 0, 0],
    leftHip: [mirror ? bHip : fHip, 0, -0.06],
    leftKnee: [mirror ? bKnee : fKnee, 0, 0],
    leftAnkle: [mirror ? -0.35 : -0.04, 0, 0],
    rightHip: [mirror ? fHip : bHip, 0, 0.06],
    rightKnee: [mirror ? fKnee : bKnee, 0, 0],
    rightAnkle: [mirror ? -0.04 : -0.35, 0, 0],
    leftShoulder: [-0.42, 0, -0.18],
    rightShoulder: [-0.42, 0, 0.18],
    leftElbow: [-0.58, 0, 0],
    rightElbow: [-0.58, 0, 0],
  };
}

/**
 * True supine posture (lying flat on back facing +Y sky, head toward -X or +X).
 * Replaces sideways `rotation.z = Math.PI / 2` hacks!
 */
export function lieSupinePose(
  char,
  { pillowX = -0.49, z = -0.65, mattressY = 0.5, headToward = -1, breath = 0, hideFootwear = true } = {}
) {
  const d = char.dimensions;
  const scale = char.root.scale.x;
  // Local head center sits at y = hipHeight + torsoLen + neckLen + hry * 0.88 inside root!
  const rootToHead = (char.hipHeight + d.torsoLen + d.neckLen + d.hry * 0.88) * scale;
  const backThickness = 0.11 * char.scaleFactor * scale;

  char.root.visible = true;
  if (char.shadowDisc) char.shadowDisc.visible = false;
  if (typeof char.setFootwearVisible === 'function') char.setFootwearVisible(!hideFootwear);
  char.root.rotation.order = 'YXZ';
  // headToward = -1 -> head toward -X, face straight UP (+Y)
  char.root.rotation.set(-Math.PI / 2, headToward < 0 ? Math.PI / 2 : -Math.PI / 2, 0);
  char.root.position.set(pillowX + (headToward < 0 ? rootToHead : -rootToHead), mattressY + backThickness, z);

  const pose = {
    ...getRestPose(char),
    hipY: char.hipHeight,
    chestRot: [-breath * 0.6, 0, 0],
    headRot: [0.04, 0, 0],
    leftShoulder: [0.06, 0, -0.16],
    rightShoulder: [0.06, 0, 0.16],
    leftElbow: [-0.28, 0, 0],
    rightElbow: [-0.28, 0, 0],
    leftHip: [0.04, 0, -0.05],
    rightHip: [0.04, 0, 0.05],
    leftKnee: [0.08, 0, 0],
    rightKnee: [0.08, 0, 0],
    leftGrip: 'relaxed',
    rightGrip: 'relaxed',
  };
  char.setPose(pose);
  return pose;
}

/**
 * Side-lying posture resting cleanly on mattress surface.
 */
export function lieSidePose(
  char,
  { pillowX = -0.49, z = -0.65, mattressY = 0.5, side = 'left' } = {}
) {
  const d = char.dimensions;
  const scale = char.root.scale.x;
  const rootToHead = (char.hipHeight + d.torsoLen + d.neckLen + d.hry * 0.88) * scale;
  const hipThickness = 0.14 * char.scaleFactor * scale;

  char.root.visible = true;
  if (char.shadowDisc) char.shadowDisc.visible = false;
  char.root.rotation.order = 'YXZ';
  const roll = side === 'left' ? Math.PI / 2 : -Math.PI / 2;
  char.root.rotation.set(0, 0, roll);
  char.root.position.set(pillowX + (side === 'left' ? rootToHead : -rootToHead), mattressY + hipThickness, z);

  const pose = {
    ...getRestPose(char),
    hipY: char.hipHeight,
    chestRot: [0.08, 0, 0],
    leftHip: [-0.36, 0, 0],
    rightHip: [-0.52, 0, 0],
    leftKnee: [0.65, 0, 0],
    rightKnee: [0.85, 0, 0],
    leftShoulder: [-0.32, 0, -0.14],
    rightShoulder: [-0.38, 0, 0.14],
    leftElbow: [-0.62, 0, 0],
    rightElbow: [-0.74, 0, 0],
  };
  char.setPose(pose);
  return pose;
}

/* -------------------------------------------------------------------------- */
/*                        Reusable Narrative Action Clips                      */
/* -------------------------------------------------------------------------- */

export function actPhoneTap(p = 0, t = 0, { basePose = null } = {}) {
  const tap = Math.sin(clamp01((p - 0.25) / 0.45) * Math.PI);
  const recoil = Math.max(0, tap) * 0.08;
  return {
    ...(basePose || {}),
    rightShoulder: [-0.78, 0.06, 0.18],
    rightElbow: [-1.18 + recoil, 0, 0.24],
    rightWrist: [0.12 - recoil * 0.8, -0.1, 0],
    rightGrip: 'holdCard',
    leftShoulder: [-0.72 + tap * -0.14, 0, -0.16],
    leftElbow: [-1.16 - tap * 0.18, 0, -0.22],
    leftWrist: [-0.08 + tap * 0.16, 0, 0],
    leftGrip: tap > 0.3 ? 'point' : 'relaxed',
    headRot: [0.18 + tap * 0.04, -0.05, Math.sin(t * 1.4) * 0.015],
  };
}

/**
 * Real IK fingertip-to-screen press: holds device in `holdSide` and drives the
 * opposite `tapSide` arm via 2-bone IK so the pointing finger physically travels
 * in an arc to press `buttonLocal` on the device's +Z screen face.
 * Returns `{ pressAmount, pressed, buttonWorld, fingerDist }` to drive UI feedback.
 */
export function actScreenPress(
  char,
  deviceObj,
  {
    holdSide = 'right',
    tapSide = 'left',
    buttonLocal = [0, -0.095, 0.028],
    hoverDist = 0.095,
    p = 0,
    t = 0,
    basePose = null,
    localOffset = [0.01, -0.05, 0.068],
    localRotation = [-0.42, 0, 0],
    pressStart = 0.28,
    pressEnd = 0.72,
  } = {}
) {
  const k = clamp01((p - pressStart) / Math.max(0.01, pressEnd - pressStart));
  const pressAmount = Math.sin(k * Math.PI); // 0 -> 1 at peak contact -> 0
  const pressed = pressAmount > 0.72;
  const recoil = pressAmount * 0.045;

  const holdPose = {
    ...(basePose || {}),
    chestRot: [0.08, 0, 0],
    headRot: [0.22 + pressAmount * 0.03, 0, Math.sin(t * 1.3) * 0.01],
    [holdSide + 'Shoulder']: [-0.76, holdSide === 'right' ? 0.16 : -0.16, holdSide === 'right' ? 0.12 : -0.12],
    [holdSide + 'Elbow']: [-1.14 + recoil, 0, holdSide === 'right' ? 0.26 : -0.26],
    [holdSide + 'Wrist']: [0.14 - recoil * 0.7, holdSide === 'right' ? -0.14 : 0.14, 0],
    [holdSide + 'Grip']: 'holdCard',
    [tapSide + 'Grip']: 'point',
  };
  char.setPose(holdPose);

  if (!deviceObj) {
    return { pressAmount, pressed, buttonWorld: null, fingerDist: Infinity };
  }

  char.attachPropToHand(deviceObj, holdSide, {
    grip: 'holdCard',
    localOffset,
    localRotation,
    clearance: 0.022,
  });
  deviceObj.updateMatrixWorld(true);

  const Vec3 = deviceObj.position.constructor;
  const buttonWorld = deviceObj.localToWorld(new Vec3(buttonLocal[0], buttonLocal[1], buttonLocal[2]));
  const screenNormal = deviceObj.localToWorld(new Vec3(0, 0, 1)).sub(deviceObj.getWorldPosition(new Vec3())).normalize();

  // Arc fingertip from hover point in front of screen -> exact button contact -> lift off
  const approach = smoothstep(pressAmount);
  const standoff = lerp(hoverDist, 0.008, approach);
  const arcLift = Math.sin(k * Math.PI) * (1 - approach) * 0.03;
  const target = buttonWorld.clone().addScaledVector(screenNormal, standoff);
  target.y += arcLift;

  const tapArm = char.getArm(tapSide, { anatomical: false });
  const pole = new Vec3(0, -1, 0);
  const fingerDist = solveTwoBoneArmIK(tapArm, target, pole);
  return { pressAmount, pressed, buttonWorld, fingerDist };
}

/**
 * Computes an Over-The-Shoulder / 3/4 screen-facing camera setup on the device's
 * readable +Z hemisphere so hero phone/tablet/photo beats NEVER shoot the opaque back.
 */
export function frameOTSDevice(
  actor,
  deviceObj,
  { side = 1, yawOffset = 0.28, elev = 0.12, focusSize = 0.78 } = {}
) {
  actor.root.updateMatrixWorld(true);
  deviceObj.updateMatrixWorld(true);
  const Vec3 = deviceObj.position.constructor;
  const devPos = deviceObj.getWorldPosition(new Vec3());
  const screenNormal = deviceObj.localToWorld(new Vec3(0, 0, 1)).sub(devPos).normalize();
  const screenYaw = Math.atan2(screenNormal.x, screenNormal.z);
  return {
    focus: devPos.clone().add(new Vec3(0, 0.02, 0)),
    yaw: screenYaw + side * yawOffset,
    elev,
    focusSize,
  };
}

/**
 * Places a flat or propped object flush on `surfaceY` without slicing through the tabletop.
 */
export function placeOnSurface(
  propObj,
  surfaceY,
  { x = 0, z = 0, halfThickness = 0.014, tiltX = -Math.PI / 2, rotY = 0, rotZ = 0, propHeight = 0 } = {}
) {
  if (!propObj) return propObj;
  // If tilted up from flat (-PI/2), raise center by sin(abs(tilt + PI/2)) * propHeight/2 so bottom edge never clips table
  const liftAngle = Math.abs(tiltX + Math.PI / 2);
  const tiltLift = propHeight > 0 ? Math.sin(liftAngle) * (propHeight * 0.5) : 0;
  propObj.position.set(x, surfaceY + halfThickness + tiltLift, z);
  propObj.rotation.set(tiltX, rotY, rotZ);
  propObj.visible = true;
  return propObj;
}

export function actPhoneCall(p = 0, t = 0, { dropping = false } = {}) {
  const k = dropping ? smoothstep(p) : 1 - smoothstep(clamp01(p * 1.2));
  const armDrop = dropping ? k : 0;
  return {
    rightShoulder: [lerp(-1.42, -0.35, armDrop), 0.1, lerp(0.32, 0.14, armDrop)],
    rightElbow: [lerp(-1.72, -0.58, armDrop), 0, lerp(0.45, 0.08, armDrop)],
    rightWrist: [0.15, -0.25, 0],
    rightGrip: 'holdCard',
    chestRot: [lerp(0.04, 0.16, armDrop), 0, lerp(-0.04, 0.03, armDrop)],
    headRot: [lerp(0.04, 0.24, armDrop), lerp(-0.1, 0, armDrop), lerp(0.08, -0.05, armDrop) + Math.sin(t * 1.6) * 0.01],
  };
}

export function actWrite(p = 0, t = 0, { basePose = null } = {}) {
  const strokeX = Math.sin(t * 9.5 + p * 12.0) * 0.12;
  const strokeZ = Math.cos(t * 5.2 + p * 6.0) * 0.065;
  return {
    ...(basePose || {}),
    chestRot: [0.18, -0.06, 0],
    headRot: [0.26, -0.04 + strokeX * 0.45, 0],
    leftShoulder: [-0.66, 0, -0.18],
    leftElbow: [-1.14, 0, -0.2],
    leftGrip: 'holdCard',
    rightShoulder: [-0.74 + strokeZ, -0.08 + strokeX, 0.16],
    rightElbow: [-1.06 + strokeX * 0.65, 0, 0.16],
    rightWrist: [-0.22 + strokeZ * 1.9, strokeX * 1.5, -0.18],
    rightGrip: 'pinch',
  };
}

export function actDraw(p = 0, t = 0, char = null) {
  const stroke = Math.sin(t * 7.8 + p * 8.0);
  const sweep = Math.cos(t * 3.4);
  const base = char ? crouchPose(char, 0.92) : {};
  return {
    ...base,
    chestRot: [0.34, sweep * 0.08, 0],
    headRot: [0.18, sweep * 0.08, 0],
    leftShoulder: [-0.68, 0, -0.2],
    leftElbow: [-0.68, 0, -0.1],
    leftGrip: 'open',
    rightShoulder: [-0.88 + stroke * 0.09, sweep * 0.14, 0.16],
    rightElbow: [-0.62 - stroke * 0.12, 0, 0.08],
    rightWrist: [stroke * 0.18, sweep * 0.16, -0.2],
    rightGrip: 'pinch',
  };
}

export function actHandOff(
  giver,
  receiver,
  propObj,
  p = 0,
  t = 0,
  { giverSide = 'right', receiverSide = 'left', grip = 'holdCard', transferAt = 0.5 } = {}
) {
  const reachOut = Math.sin(clamp01(p) * Math.PI);
  const beforeTransfer = p < transferAt;

  giver.setPose({
    rightShoulder: [-0.22 - reachOut * 0.85, 0, 0.15],
    rightElbow: [-0.32 - (1 - reachOut) * 0.55, 0, 0],
    rightGrip: beforeTransfer ? grip : 'open',
    chestRot: [0.06 + reachOut * 0.14, 0, 0],
  });
  receiver.setPose({
    leftShoulder: [-0.18 - reachOut * 0.78, 0, -0.15],
    leftElbow: [-0.36 - (1 - reachOut) * 0.5, 0, 0],
    leftGrip: beforeTransfer ? 'open' : grip,
    chestRot: [0.04 + reachOut * 0.1, 0, 0],
  });

  if (propObj) {
    const owner = beforeTransfer ? giver : receiver;
    const side = beforeTransfer ? giverSide : receiverSide;
    owner.attachPropToHand(propObj, side, { grip });
  }
  void t;
  return { transferred: !beforeTransfer, reachOut };
}

export function actHug(actorA, actorB, p = 0, t = 0, { center = [0, 0, 0.4], gap = 0.42 } = {}) {
  const k = smoothstep(clamp01(p * 1.4));
  const halfGap = lerp(gap + 0.18, gap * 0.58, k);
  const breath = Math.sin(t * 2.1) * 0.02;

  actorA.root.visible = true;
  actorB.root.visible = true;
  actorA.root.position.set(center[0] - halfGap, center[1] ?? 0, center[2]);
  actorB.root.position.set(center[0] + halfGap, center[1] ?? 0, center[2]);
  actorA.root.rotation.order = 'YXZ';
  actorB.root.rotation.order = 'YXZ';
  actorA.root.rotation.set(0, Math.PI * 0.44, 0);
  actorB.root.rotation.set(0, -Math.PI * 0.46, 0);

  const armIn = lerp(-0.55, -1.16, k);
  const elbowWrap = lerp(-0.35, -0.82, k);

  actorA.setPose({
    chestRot: [0.12 * k + breath, 0, 0.03 * k],
    headRot: [0.08 * k, 0.14 * k, -0.1 * k],
    leftShoulder: [armIn, 0, -0.34],
    rightShoulder: [armIn, 0, 0.34],
    leftElbow: [elbowWrap, 0, 0.32],
    rightElbow: [elbowWrap, 0, -0.32],
    leftGrip: 'open',
    rightGrip: 'open',
  });
  actorB.setPose({
    chestRot: [0.14 * k + breath * 0.9, 0, -0.04 * k],
    headRot: [0.1 * k, -0.16 * k, 0.12 * k],
    leftShoulder: [armIn, 0, -0.36],
    rightShoulder: [armIn, 0, 0.36],
    leftElbow: [elbowWrap, 0, 0.34],
    rightElbow: [elbowWrap, 0, -0.34],
    leftGrip: 'open',
    rightGrip: 'open',
  });
  return { hugProgress: k };
}

export function actReachAndGrip(
  char,
  side,
  targetWorld,
  gripType = 'gripCylinder',
  p = 0,
  { anatomical = false, pole = null } = {}
) {
  const k = smoothstep(clamp01(p));
  const arm = char.getArm(side, { anatomical });
  const dist = solveTwoBoneArmIK(arm, targetWorld, pole);
  const grip = k > 0.45 ? gripType : 'open';
  const key = (anatomical ? (side === 'left' ? 'right' : 'left') : side) + 'Grip';
  char.setPose({ [key]: grip });
  return { dist, gripped: k > 0.45 };
}

/* -------------------------------------------------------------------------- */
/*                          QA / Grounding Diagnostics                         */
/* -------------------------------------------------------------------------- */

export function measureFootGrounding(char) {
  char.root.updateMatrixWorld(true);
  const Vec3 = char.root.position.constructor;
  const ly = char.joints.leftLeg.foot.getWorldPosition(new Vec3()).y;
  const ry = char.joints.rightLeg.foot.getWorldPosition(new Vec3()).y;
  return { leftY: ly, rightY: ry, minY: Math.min(ly, ry) };
}

export function measureHandPropDistance(char, side, propObj, { anatomical = false } = {}) {
  if (!propObj) return Infinity;
  char.root.updateMatrixWorld(true);
  propObj.updateMatrixWorld(true);
  const Vec3 = char.root.position.constructor;
  const handPos = char.getArm(side, { anatomical }).hand.getWorldPosition(new Vec3());
  const propPos = propObj.getWorldPosition(new Vec3());
  return handPos.distanceTo(propPos);
}
