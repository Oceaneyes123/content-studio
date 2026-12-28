/**
 * Storybook Toon Stickman — Deterministic Expression, Gaze & Blink Engine.
 * Engine-agnostic pure data + helper functions compatible with Three.js rigs.
 * Zero Math.random(), zero dt accumulation, fully seek-safe as a pure function of `t`.
 */

export const EXPRESSION_NAMES = [
  'neutral',
  'happy',
  'talk',
  'wink',
  'joyClosed',
  'surprised',
  'skeptical',
  'determined',
];

/**
 * Pure preset definitions for the 8 readable storybook expressions.
 *
 * Rotation convention (in local brow/eye space facing outward from +Z face):
 *  - left (viewer's left, side = -1): +rotZ raises INNER corner (sad/friendly arch), -rotZ lowers INNER corner (angry/V-furrow).
 *  - right (viewer's right, side = +1): -rotZ raises INNER corner (sad/friendly arch), +rotZ lowers INNER corner (angry/V-furrow).
 */
export const EXPRESSIONS = {
  neutral: {
    leftEyeClosed: false,
    rightEyeClosed: false,
    leftEyeScaleX: 1.0,
    leftEyeScaleY: 0.96,
    rightEyeScaleX: 1.0,
    rightEyeScaleY: 0.96,
    leftPupilScale: 1.0,
    rightPupilScale: 1.0,
    leftLidTop: 0.0,
    rightLidTop: 0.0,
    leftLidTilt: 0.0,
    rightLidTilt: 0.0,
    lookX: 0.0,
    lookY: 0.0,
    leftBrowY: 0.002,
    rightBrowY: 0.002,
    leftBrowRotZ: 0.04,
    rightBrowRotZ: -0.04,
    mouthStyle: 'smile', // 'smile' | 'open' | 'o' | 'smirk' | 'shout'
    mouthScaleX: 0.95,
    mouthScaleY: 0.85,
    mouthOffsetX: 0.0,
    mouthOffsetY: 0.004,
    mouthRotZ: 0.0,
    blushOpacity: 0.50,
    blushScale: 0.96,
    mustacheY: 0.0,
    mustacheTilt: 0.0,
    headScaleX: 1.0,
    headScaleY: 1.0,
    headScaleZ: 1.0,
    headRotX: 0.0,
    headRotY: 0.0,
    headRotZ: 0.0,
    allowAutoBlink: true,
  },
  happy: {
    leftEyeClosed: false,
    rightEyeClosed: false,
    leftEyeScaleX: 1.02,
    leftEyeScaleY: 1.02,
    rightEyeScaleX: 1.02,
    rightEyeScaleY: 1.02,
    leftPupilScale: 1.02,
    rightPupilScale: 1.02,
    leftLidTop: 0.0,
    rightLidTop: 0.0,
    leftLidTilt: 0.0,
    rightLidTilt: 0.0,
    lookX: 0.0,
    lookY: 0.04,
    leftBrowY: 0.011,
    rightBrowY: 0.011,
    leftBrowRotZ: 0.11,
    rightBrowRotZ: -0.11,
    mouthStyle: 'open',
    mouthScaleX: 1.08,
    mouthScaleY: 1.0,
    mouthOffsetX: 0.0,
    mouthOffsetY: 0.0,
    mouthRotZ: 0.0,
    blushOpacity: 0.86,
    blushScale: 1.05,
    mustacheY: 0.003,
    mustacheTilt: 0.03,
    headScaleX: 1.01,
    headScaleY: 1.01,
    headScaleZ: 1.0,
    headRotX: -0.02,
    headRotY: 0.0,
    headRotZ: 0.02,
    allowAutoBlink: true,
  },
  talk: {
    leftEyeClosed: false,
    rightEyeClosed: false,
    leftEyeScaleX: 1.0,
    leftEyeScaleY: 1.0,
    rightEyeScaleX: 1.0,
    rightEyeScaleY: 1.0,
    leftPupilScale: 1.0,
    rightPupilScale: 1.0,
    leftLidTop: 0.0,
    rightLidTop: 0.0,
    leftLidTilt: 0.0,
    rightLidTilt: 0.0,
    lookX: 0.05,
    lookY: 0.0,
    leftBrowY: 0.010,
    rightBrowY: 0.010,
    leftBrowRotZ: 0.07,
    rightBrowRotZ: -0.07,
    mouthStyle: 'open',
    mouthScaleX: 1.0,
    mouthScaleY: 0.9,
    mouthOffsetX: 0.0,
    mouthOffsetY: 0.0,
    mouthRotZ: 0.0,
    blushOpacity: 0.72,
    blushScale: 1.0,
    mustacheY: 0.006,
    mustacheTilt: 0.04,
    headScaleX: 1.0,
    headScaleY: 1.01,
    headScaleZ: 1.0,
    headRotX: -0.02,
    headRotY: 0.0,
    headRotZ: 0.0,
    isTalking: true,
    allowAutoBlink: true,
  },
  wink: {
    leftEyeClosed: true,
    rightEyeClosed: false,
    leftEyeScaleX: 1.04,
    leftEyeScaleY: 1.04,
    rightEyeScaleX: 1.08,
    rightEyeScaleY: 1.08,
    leftPupilScale: 1.0,
    rightPupilScale: 1.02,
    leftLidTop: 0.0,
    rightLidTop: 0.0,
    leftLidTilt: 0.0,
    rightLidTilt: 0.0,
    lookX: 0.08,
    lookY: 0.03,
    leftBrowY: -0.010,
    rightBrowY: 0.022,
    leftBrowRotZ: -0.22,
    rightBrowRotZ: -0.10,
    mouthStyle: 'open',
    mouthScaleX: 1.02,
    mouthScaleY: 0.86,
    mouthOffsetX: 0.008,
    mouthOffsetY: 0.003,
    mouthRotZ: 0.08,
    blushOpacity: 0.90,
    blushScale: 1.08,
    mustacheY: 0.002,
    mustacheTilt: 0.08,
    headScaleX: 1.02,
    headScaleY: 0.99,
    headScaleZ: 1.0,
    headRotX: -0.02,
    headRotY: 0.08,
    headRotZ: -0.11,
    allowAutoBlink: false,
  },
  joyClosed: {
    leftEyeClosed: true,
    rightEyeClosed: true,
    leftEyeScaleX: 1.08,
    leftEyeScaleY: 1.08,
    rightEyeScaleX: 1.08,
    rightEyeScaleY: 1.08,
    leftPupilScale: 1.0,
    rightPupilScale: 1.0,
    leftLidTop: 0.0,
    rightLidTop: 0.0,
    leftLidTilt: 0.0,
    rightLidTilt: 0.0,
    lookX: 0.0,
    lookY: 0.0,
    leftBrowY: 0.022,
    rightBrowY: 0.022,
    leftBrowRotZ: 0.16,
    rightBrowRotZ: -0.16,
    mouthStyle: 'open',
    mouthScaleX: 1.18,
    mouthScaleY: 1.12,
    mouthOffsetX: 0.0,
    mouthOffsetY: -0.002,
    mouthRotZ: 0.0,
    blushOpacity: 1.0,
    blushScale: 1.16,
    mustacheY: 0.006,
    mustacheTilt: 0.0,
    headScaleX: 1.03,
    headScaleY: 0.98,
    headScaleZ: 1.01,
    headRotX: -0.05,
    headRotY: 0.0,
    headRotZ: 0.03,
    allowAutoBlink: false,
  },
  surprised: {
    leftEyeClosed: false,
    rightEyeClosed: false,
    leftEyeScaleX: 1.12,
    leftEyeScaleY: 1.16,
    rightEyeScaleX: 1.12,
    rightEyeScaleY: 1.16,
    leftPupilScale: 0.78,
    rightPupilScale: 0.78,
    leftLidTop: 0.0,
    rightLidTop: 0.0,
    leftLidTilt: 0.0,
    rightLidTilt: 0.0,
    lookX: 0.0,
    lookY: 0.06,
    leftBrowY: 0.030,
    rightBrowY: 0.030,
    leftBrowRotZ: 0.22,
    rightBrowRotZ: -0.22,
    mouthStyle: 'o',
    mouthScaleX: 0.88,
    mouthScaleY: 1.24,
    mouthOffsetX: 0.0,
    mouthOffsetY: -0.004,
    mouthRotZ: 0.0,
    blushOpacity: 0.34,
    blushScale: 0.9,
    mustacheY: 0.009,
    mustacheTilt: 0.0,
    headScaleX: 0.97,
    headScaleY: 1.045,
    headScaleZ: 0.99,
    headRotX: -0.04,
    headRotY: 0.0,
    headRotZ: 0.0,
    allowAutoBlink: true,
  },
  skeptical: {
    leftEyeClosed: false,
    rightEyeClosed: false,
    leftEyeScaleX: 1.0,
    leftEyeScaleY: 0.96,
    rightEyeScaleX: 1.02,
    rightEyeScaleY: 1.02,
    leftPupilScale: 0.96,
    rightPupilScale: 0.96,
    leftLidTop: 0.34,
    rightLidTop: 0.12,
    leftLidTilt: -0.06,
    rightLidTilt: 0.04,
    lookX: 0.45,
    lookY: 0.06,
    leftBrowY: -0.018,
    rightBrowY: 0.028,
    leftBrowRotZ: -0.18,
    rightBrowRotZ: -0.14,
    mouthStyle: 'smirk',
    mouthScaleX: 0.96,
    mouthScaleY: 0.90,
    mouthOffsetX: 0.012,
    mouthOffsetY: 0.005,
    mouthRotZ: 0.16,
    blushOpacity: 0.36,
    blushScale: 0.94,
    mustacheY: 0.001,
    mustacheTilt: 0.10,
    headScaleX: 1.0,
    headScaleY: 1.0,
    headScaleZ: 1.0,
    headRotX: 0.01,
    headRotY: -0.14,
    headRotZ: 0.06,
    allowAutoBlink: true,
  },
  determined: {
    leftEyeClosed: false,
    rightEyeClosed: false,
    leftEyeScaleX: 1.04,
    leftEyeScaleY: 0.96,
    rightEyeScaleX: 1.04,
    rightEyeScaleY: 0.96,
    leftPupilScale: 0.86,
    rightPupilScale: 0.86,
    leftLidTop: 0.36,
    rightLidTop: 0.36,
    leftLidTilt: -0.24,
    rightLidTilt: 0.24,
    lookX: 0.0,
    lookY: -0.05,
    leftBrowY: -0.010,
    rightBrowY: -0.010,
    leftBrowRotZ: -0.34,
    rightBrowRotZ: 0.34,
    mouthStyle: 'shout',
    mouthScaleX: 1.18,
    mouthScaleY: 1.05,
    mouthOffsetX: 0.0,
    mouthOffsetY: -0.003,
    mouthRotZ: 0.0,
    blushOpacity: 0.42,
    blushScale: 0.96,
    mustacheY: 0.005,
    mustacheTilt: 0.0,
    headScaleX: 1.025,
    headScaleY: 0.97,
    headScaleZ: 1.02,
    headRotX: 0.08,
    headRotY: 0.0,
    headRotZ: 0.0,
    allowAutoBlink: true,
  },
};

const NUMERIC_KEYS = [
  'leftEyeScaleX', 'leftEyeScaleY', 'rightEyeScaleX', 'rightEyeScaleY',
  'leftPupilScale', 'rightPupilScale',
  'leftLidTop', 'rightLidTop', 'leftLidTilt', 'rightLidTilt',
  'lookX', 'lookY',
  'leftBrowY', 'rightBrowY', 'leftBrowRotZ', 'rightBrowRotZ',
  'mouthScaleX', 'mouthScaleY', 'mouthOffsetX', 'mouthOffsetY', 'mouthRotZ',
  'blushOpacity', 'blushScale', 'mustacheY', 'mustacheTilt',
  'headScaleX', 'headScaleY', 'headScaleZ',
  'headRotX', 'headRotY', 'headRotZ',
];

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function easeInOutQuad(x) {
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

/**
 * Smoothly blend two named expression presets.
 */
export function blendExpression(fromName, toName, alpha = 0) {
  const a = EXPRESSIONS[fromName] || EXPRESSIONS.neutral;
  const b = EXPRESSIONS[toName] || EXPRESSIONS.happy;
  const k = easeInOutQuad(clamp01(alpha));
  const out = {};
  for (const key of NUMERIC_KEYS) {
    out[key] = a[key] + (b[key] - a[key]) * k;
  }
  const useTargetDiscrete = k >= 0.5;
  out.leftEyeClosed = useTargetDiscrete ? b.leftEyeClosed : a.leftEyeClosed;
  out.rightEyeClosed = useTargetDiscrete ? b.rightEyeClosed : a.rightEyeClosed;
  out.mouthStyle = useTargetDiscrete ? b.mouthStyle : a.mouthStyle;
  out.allowAutoBlink = useTargetDiscrete ? b.allowAutoBlink : a.allowAutoBlink;
  out.isTalking = Boolean(useTargetDiscrete ? b.isTalking : a.isTalking);
  return out;
}

/**
 * Deterministic keyframed expression evaluator.
 * @param {Array<{t:number, expr:string, blend?:number, lookX?:number, lookY?:number}>} keyframes
 * @param {number} t - Time in seconds
 */
export function evaluateExpressionTimeline(keyframes, t = 0) {
  if (!Array.isArray(keyframes) || keyframes.length === 0) {
    return blendExpression('neutral', 'neutral', 0);
  }
  if (keyframes.length === 1 || t <= keyframes[0].t) {
    const first = keyframes[0];
    const base = blendExpression(first.expr, first.expr, 1);
    if (typeof first.lookX === 'number') base.lookX = first.lookX;
    if (typeof first.lookY === 'number') base.lookY = first.lookY;
    return base;
  }
  let idx = 0;
  for (let i = 0; i < keyframes.length; i++) {
    if (t >= keyframes[i].t) idx = i;
  }
  const prev = keyframes[Math.max(0, idx - 1)];
  const curr = keyframes[idx];
  const blendDur = curr.blend ?? 0.16;
  const alpha = blendDur > 0 ? clamp01((t - curr.t) / blendDur) : 1;
  const out = blendExpression(prev.expr, curr.expr, alpha);
  if (typeof curr.lookX === 'number') {
    const prevX = typeof prev.lookX === 'number' ? prev.lookX : (EXPRESSIONS[prev.expr]?.lookX ?? 0);
    out.lookX = prevX + (curr.lookX - prevX) * easeInOutQuad(alpha);
  }
  if (typeof curr.lookY === 'number') {
    const prevY = typeof prev.lookY === 'number' ? prev.lookY : (EXPRESSIONS[prev.expr]?.lookY ?? 0);
    out.lookY = prevY + (curr.lookY - prevY) * easeInOutQuad(alpha);
  }
  return out;
}

/**
 * Deterministic periodic blink curve (0 = open, 1 = fully closed).
 * Crisp ~0.14s blink every ~3.1s.
 */
export function getAutoBlinkFactor(t, { period = 3.1, duration = 0.14, phase = 0.7 } = {}) {
  const local = ((t + phase) % period + period) % period;
  if (local >= duration) return 0;
  const u = local / duration;
  // Crisp fast close, brief hold, smooth open
  if (u < 0.35) return easeInOutQuad(u / 0.35);
  if (u < 0.55) return 1.0;
  return 1.0 - easeInOutQuad((u - 0.55) / 0.45);
}

/**
 * Deterministic viseme-like mouth cadence for 'talk' expression.
 * Returns { scaleX, scaleY, style, openness }.
 */
export function evaluateTalkViseme(t, externalPulse = null) {
  if (typeof externalPulse === 'number') {
    const p = clamp01(externalPulse);
    return {
      scaleX: 0.90 + p * 0.20,
      scaleY: 0.62 + p * 0.58,
      style: p > 0.78 ? 'o' : 'open',
      openness: p,
    };
  }
  // Multi-harmonic cadence cycling across small / wide / open-O syllables
  const w1 = 0.5 + 0.5 * Math.sin(t * 11.5);
  const w2 = 0.5 + 0.5 * Math.sin(t * 6.8 + 1.1);
  const w3 = 0.5 + 0.5 * Math.cos(t * 16.2 + 0.4);
  const openness = clamp01(w1 * 0.55 + w2 * 0.3 + w3 * 0.15);
  const roundFactor = 0.5 + 0.5 * Math.sin(t * 3.7 + 0.8);
  if (roundFactor > 0.74 && openness > 0.55) {
    return {
      scaleX: 0.76 + openness * 0.14,
      scaleY: 0.88 + openness * 0.38,
      style: 'o',
      openness,
    };
  }
  return {
    scaleX: 0.90 + (1 - roundFactor) * 0.28 + openness * 0.08,
    scaleY: 0.50 + openness * 0.70,
    style: 'open',
    openness,
  };
}

function applyEye(eye, closed, scaleX, scaleY, pupilScale, lidTop, lidTilt, lookX, lookY, blinkAmt) {
  const showClosedArc = closed || blinkAmt > 0.62;
  eye.scaleGroup.visible = !showClosedArc;
  eye.winkArc.visible = showClosedArc;

  if (showClosedArc) {
    eye.winkArc.scale.set(scaleX, closed ? 1.0 : 0.75, 1);
    return;
  }

  // Slight vertical squash just before/after blink threshold
  const blinkSquash = blinkAmt > 0 ? Math.max(0.18, 1 - blinkAmt * 1.1) : 1.0;
  eye.scaleGroup.scale.set(scaleX, scaleY * blinkSquash, 1);
  eye.pupil.scale.setScalar(pupilScale);

  // Clamp iris + pupil + catchlights strictly inside the sclera ring (0.056 - 0.036 = 0.020)
  const maxGaze = 0.0175;
  let gx = lookX * maxGaze;
  let gy = lookY * maxGaze;
  const len = Math.hypot(gx, gy);
  if (len > maxGaze) {
    gx = (gx / len) * maxGaze;
    gy = (gy / len) * maxGaze;
  }
  eye.irisPivot.position.x = gx;
  eye.irisPivot.position.y = gy;

  // Upper eyelid hood (true circular-chord cap for skeptical / determined squints)
  if (typeof eye.updateLid === 'function') {
    eye.updateLid(lidTop, lidTilt);
  } else if (eye.lidHood) {
    if (lidTop > 0.02) {
      eye.lidHood.visible = true;
      eye.lidHood.position.y = 0.058 - lidTop * 0.108;
      eye.lidHood.rotation.z = lidTilt;
    } else {
      eye.lidHood.visible = false;
    }
  }
}

/**
 * Apply an expression state object or preset name directly onto a character face rig.
 *
 * @param {object} faceRig - Returned by createStorybookStickman() as `hero.face`
 * @param {string|object} exprOrState - Preset name from EXPRESSION_NAMES or blended state object
 * @param {number} t - Deterministic timestamp in seconds
 * @param {object} [options]
 * @param {boolean} [options.autoBlink=true]
 * @param {number|null} [options.talkPulse=null]
 * @param {number} [options.lookX] - Optional override gaze X (-1..1)
 * @param {number} [options.lookY] - Optional override gaze Y (-1..1)
 * @param {boolean} [options.applyHeadMotion=false] - Apply preset head tilt/stretch automatically
 */
export function applyExpression(faceRig, exprOrState = 'happy', t = 0, options = {}) {
  const state =
    typeof exprOrState === 'string'
      ? EXPRESSIONS[exprOrState] || EXPRESSIONS.happy
      : exprOrState;

  const autoBlink = options.autoBlink !== false && state.allowAutoBlink !== false;
  const blinkAmt = autoBlink ? getAutoBlinkFactor(t, options.blink) : 0;

  const lookX = typeof options.lookX === 'number' ? options.lookX : state.lookX;
  const lookY = typeof options.lookY === 'number' ? options.lookY : state.lookY;

  applyEye(
    faceRig.leftEye,
    state.leftEyeClosed,
    state.leftEyeScaleX,
    state.leftEyeScaleY,
    state.leftPupilScale,
    state.leftLidTop,
    state.leftLidTilt,
    lookX,
    lookY,
    blinkAmt
  );
  applyEye(
    faceRig.rightEye,
    state.rightEyeClosed,
    state.rightEyeScaleX,
    state.rightEyeScaleY,
    state.rightPupilScale,
    state.rightLidTop,
    state.rightLidTilt,
    lookX,
    lookY,
    blinkAmt
  );

  // Talk viseme modulation
  let mouthStyle = state.mouthStyle || 'open';
  let mouthScaleX = state.mouthScaleX;
  let mouthScaleY = state.mouthScaleY;
  let browTalkLift = 0;
  let mustacheTalkBounce = 0;

  if (state.isTalking || exprOrState === 'talk') {
    const v = evaluateTalkViseme(t, options.talkPulse);
    mouthStyle = v.style;
    mouthScaleX = v.scaleX;
    mouthScaleY = v.scaleY;
    browTalkLift = v.openness * 0.012;
    mustacheTalkBounce = v.openness * 0.007;
  }

  // Eyebrows
  const lb = faceRig.leftBrow;
  const rb = faceRig.rightBrow;
  lb.position.x = lb.userData.basePos.x;
  lb.position.y = lb.userData.basePos.y + state.leftBrowY + browTalkLift;
  lb.position.z = lb.userData.basePos.z;
  lb.rotation.set(
    lb.userData.baseRot.x,
    lb.userData.baseRot.y,
    lb.userData.baseRot.z + state.leftBrowRotZ
  );

  rb.position.x = rb.userData.basePos.x;
  rb.position.y = rb.userData.basePos.y + state.rightBrowY + browTalkLift;
  rb.position.z = rb.userData.basePos.z;
  rb.rotation.set(
    rb.userData.baseRot.x,
    rb.userData.baseRot.y,
    rb.userData.baseRot.z + state.rightBrowRotZ
  );

  // Mouth variant visibility
  const mv = faceRig.mouthVariants;
  if (mv) {
    mv.open.visible = mouthStyle === 'open';
    mv.smile.visible = mouthStyle === 'smile';
    mv.o.visible = mouthStyle === 'o';
    mv.smirk.visible = mouthStyle === 'smirk';
    mv.shout.visible = mouthStyle === 'shout';
  }
  const mp = faceRig.mouthPivot;
  mp.position.x = mp.userData.basePos.x + (state.mouthOffsetX || 0);
  mp.position.y = mp.userData.basePos.y + (state.mouthOffsetY || 0);
  mp.position.z = mp.userData.basePos.z;
  mp.rotation.set(
    mp.userData.baseRot.x,
    mp.userData.baseRot.y,
    mp.userData.baseRot.z + (state.mouthRotZ || 0)
  );
  mp.scale.set(mouthScaleX, mouthScaleY, 1);

  // Mustache secondary bounce coupled to mouth openness
  const mu = faceRig.mustacheGroup;
  if (mu && mu.userData.basePos) {
    mu.position.y = mu.userData.basePos.y + (state.mustacheY || 0) + mustacheTalkBounce;
    mu.rotation.z = mu.userData.baseRot.z + (state.mustacheTilt || 0);
  }

  // Dynamic rosy cheek blush
  if (faceRig.blushMat) {
    faceRig.blushMat.opacity = Math.max(0, Math.min(1, state.blushOpacity ?? 0.65));
  }
  if (faceRig.blushMeshes) {
    const bs = state.blushScale ?? 1.0;
    for (const m of faceRig.blushMeshes) {
      m.scale.set(bs, bs, 1);
    }
  }

  // Optional preset head squash-and-stretch + tilt
  if (faceRig.headGroup) {
    const sx = state.headScaleX ?? 1.0;
    const sy = state.headScaleY ?? 1.0;
    const sz = state.headScaleZ ?? 1.0;
    faceRig.headGroup.scale.set(sx, sy, sz);
    if (options.applyHeadMotion) {
      faceRig.headGroup.rotation.x += state.headRotX || 0;
      faceRig.headGroup.rotation.y += state.headRotY || 0;
      faceRig.headGroup.rotation.z += state.headRotZ || 0;
    }
  }

  return state;
}
