/**
 * Urban Clay Diorama — Deterministic Facial Expression Engine.
 * 14 presets (8 core + 6 narrative drama):
 *   neutral, happy, laugh, talk, focused, surprised, sad, blink,
 *   worried, guilty, crying, forcedSmile, sleep, skeptical
 */

export const EXPRESSION_NAMES = [
  'neutral',
  'happy',
  'laugh',
  'talk',
  'focused',
  'surprised',
  'sad',
  'blink',
  'worried',
  'guilty',
  'crying',
  'forcedSmile',
  'sleep',
  'skeptical',
];

export const EXPRESSIONS = {
  neutral: {
    eyeScaleX: 1.0,
    eyeScaleY: 1.0,
    browY: 0.0,
    browTiltL: -0.04,
    browTiltR: 0.04,
    mouthMode: 'smile',
    mouthScaleX: 0.85,
    mouthScaleY: 0.42,
    headSquash: 1.0,
    headTilt: 0.0,
    tears: 0,
    isSleep: false,
    isTalk: false,
  },
  happy: {
    eyeScaleX: 1.0,
    eyeScaleY: 1.02,
    browY: 0.012,
    browTiltL: 0.06,
    browTiltR: -0.06,
    mouthMode: 'smile',
    mouthScaleX: 1.15,
    mouthScaleY: 1.1,
    headSquash: 1.01,
    headTilt: -0.04,
    tears: 0,
    isSleep: false,
    isTalk: false,
  },
  laugh: {
    eyeScaleX: 1.0,
    eyeScaleY: 0.88,
    browY: 0.022,
    browTiltL: 0.12,
    browTiltR: -0.12,
    mouthMode: 'laugh',
    mouthScaleX: 1.08,
    mouthScaleY: 1.05,
    headSquash: 1.03,
    headTilt: 0.05,
    tears: 0,
    isSleep: false,
    isTalk: false,
  },
  talk: {
    eyeScaleX: 1.0,
    eyeScaleY: 1.0,
    browY: 0.008,
    browTiltL: 0.04,
    browTiltR: -0.04,
    mouthMode: 'o',
    mouthScaleX: 1.0,
    mouthScaleY: 0.85,
    headSquash: 1.0,
    headTilt: 0.02,
    tears: 0,
    isSleep: false,
    isTalk: true,
  },
  focused: {
    eyeScaleX: 1.0,
    eyeScaleY: 0.9,
    browY: -0.012,
    browTiltL: -0.16,
    browTiltR: 0.16,
    mouthMode: 'smile',
    mouthScaleX: 0.72,
    mouthScaleY: 0.25,
    headSquash: 0.99,
    headTilt: -0.02,
    tears: 0,
    isSleep: false,
    isTalk: false,
  },
  surprised: {
    eyeScaleX: 1.12,
    eyeScaleY: 1.18,
    browY: 0.036,
    browTiltL: 0.14,
    browTiltR: -0.14,
    mouthMode: 'o',
    mouthScaleX: 0.92,
    mouthScaleY: 1.28,
    headSquash: 1.04,
    headTilt: 0.0,
    tears: 0,
    isSleep: false,
    isTalk: false,
  },
  sad: {
    eyeScaleX: 0.96,
    eyeScaleY: 0.88,
    browY: 0.006,
    browTiltL: 0.24,
    browTiltR: -0.24,
    mouthMode: 'smile',
    mouthScaleX: 0.82,
    mouthScaleY: -0.78,
    headSquash: 0.98,
    headTilt: -0.06,
    tears: 0,
    isSleep: false,
    isTalk: false,
  },
  blink: {
    eyeScaleX: 1.0,
    eyeScaleY: 0.1,
    browY: -0.004,
    browTiltL: 0.0,
    browTiltR: 0.0,
    mouthMode: 'smile',
    mouthScaleX: 0.9,
    mouthScaleY: 0.45,
    headSquash: 1.0,
    headTilt: 0.0,
    tears: 0,
    isSleep: false,
    isTalk: false,
  },
  worried: {
    eyeScaleX: 1.02,
    eyeScaleY: 1.04,
    browY: 0.018,
    browTiltL: 0.28,
    browTiltR: -0.28,
    mouthMode: 'smile',
    mouthScaleX: 0.72,
    mouthScaleY: -0.46,
    headSquash: 0.99,
    headTilt: -0.045,
    tears: 0,
    isSleep: false,
    isTalk: false,
  },
  guilty: {
    eyeScaleX: 0.94,
    eyeScaleY: 0.82,
    browY: 0.004,
    browTiltL: 0.3,
    browTiltR: -0.22,
    mouthMode: 'smile',
    mouthScaleX: 0.68,
    mouthScaleY: -0.32,
    headSquash: 0.975,
    headTilt: -0.085,
    tears: 0,
    isSleep: false,
    isTalk: false,
  },
  crying: {
    eyeScaleX: 0.98,
    eyeScaleY: 0.76,
    browY: 0.012,
    browTiltL: 0.34,
    browTiltR: -0.34,
    mouthMode: 'o',
    mouthScaleX: 1.04,
    mouthScaleY: 0.68,
    headSquash: 0.97,
    headTilt: -0.075,
    tears: 1,
    isSleep: false,
    isTalk: false,
  },
  forcedSmile: {
    eyeScaleX: 0.98,
    eyeScaleY: 0.88,
    browY: 0.01,
    browTiltL: 0.26,
    browTiltR: -0.26,
    mouthMode: 'smile',
    mouthScaleX: 1.02,
    mouthScaleY: 0.56,
    headSquash: 0.995,
    headTilt: 0.04,
    tears: 0,
    isSleep: false,
    isTalk: false,
  },
  sleep: {
    eyeScaleX: 1.0,
    eyeScaleY: 0.08,
    browY: -0.008,
    browTiltL: 0.06,
    browTiltR: -0.06,
    mouthMode: 'smile',
    mouthScaleX: 0.66,
    mouthScaleY: 0.2,
    headSquash: 1.0,
    headTilt: 0.025,
    tears: 0,
    isSleep: true,
    isTalk: false,
  },
  skeptical: {
    eyeScaleX: 0.96,
    eyeScaleY: 0.9,
    browY: 0.006,
    browTiltL: -0.22,
    browTiltR: 0.18,
    mouthMode: 'smile',
    mouthScaleX: 0.78,
    mouthScaleY: -0.18,
    headSquash: 1.0,
    headTilt: 0.065,
    tears: 0,
    isSleep: false,
    isTalk: false,
  },
};

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function resolveExpr(exprOrName) {
  if (!exprOrName) return EXPRESSIONS.neutral;
  if (typeof exprOrName === 'string') return EXPRESSIONS[exprOrName] || EXPRESSIONS.neutral;
  return { ...EXPRESSIONS.neutral, ...exprOrName };
}

export function blendExpression(from, to, alpha = 0) {
  const a = resolveExpr(from);
  const b = resolveExpr(to);
  const k = clamp01(alpha);
  return {
    eyeScaleX: lerp(a.eyeScaleX, b.eyeScaleX, k),
    eyeScaleY: lerp(a.eyeScaleY, b.eyeScaleY, k),
    browY: lerp(a.browY, b.browY, k),
    browTiltL: lerp(a.browTiltL, b.browTiltL, k),
    browTiltR: lerp(a.browTiltR, b.browTiltR, k),
    mouthMode: k < 0.5 ? a.mouthMode : b.mouthMode,
    mouthScaleX: lerp(a.mouthScaleX, b.mouthScaleX, k),
    mouthScaleY: lerp(a.mouthScaleY, b.mouthScaleY, k),
    headSquash: lerp(a.headSquash, b.headSquash, k),
    headTilt: lerp(a.headTilt, b.headTilt, k),
    tears: lerp(a.tears ?? 0, b.tears ?? 0, k),
    isSleep: k < 0.5 ? Boolean(a.isSleep) : Boolean(b.isSleep),
    isTalk: k < 0.5 ? Boolean(a.isTalk) : Boolean(b.isTalk),
  };
}

export function evaluateExpressionTimeline(keyframes, t = 0) {
  if (!Array.isArray(keyframes) || keyframes.length === 0) return EXPRESSIONS.neutral;
  if (t <= keyframes[0].t) return resolveExpr(keyframes[0].expr);
  for (let i = 0; i < keyframes.length - 1; i++) {
    const cur = keyframes[i];
    const nxt = keyframes[i + 1];
    if (t >= cur.t && t <= nxt.t) {
      const span = Math.max(0.0001, nxt.t - cur.t);
      const u = (t - cur.t) / span;
      const ease = u * u * (3 - 2 * u);
      return blendExpression(cur.expr, nxt.expr, ease);
    }
  }
  const last = keyframes[keyframes.length - 1];
  return resolveExpr(last.expr);
}

/**
 * Deterministic auto-blink pulse (0 = open, 1 = closed).
 */
function blinkFactorAt(t, period = 3.2, offset = 0.7) {
  const phase = (((t + offset) % period) + period) % period;
  if (phase > 0.14) return 0;
  return Math.sin((phase / 0.14) * Math.PI);
}

/**
 * Syllable-varied deterministic speech cadence (0..1) so talking does not look like a uniform sine wave.
 */
export function talkCadenceAt(t, seed = 0) {
  const s = t * 11.2 + seed * 1.7;
  const syllA = 0.5 + 0.5 * Math.sin(s);
  const syllB = 0.5 + 0.5 * Math.sin(s * 1.63 + 1.1);
  const syllC = 0.5 + 0.5 * Math.sin(s * 0.47 + 2.4);
  const pause = Math.sin(t * 2.9 + seed * 0.9) > -0.72 ? 1.0 : 0.12;
  const raw = (syllA * 0.52 + syllB * 0.32 + syllC * 0.16) * pause;
  return {
    open: clamp01(raw),
    wide: 0.82 + 0.34 * (0.5 + 0.5 * Math.sin(s * 0.78 + 0.5)),
    useSmileOpen: syllB > 0.72 && raw > 0.25 && raw < 0.55,
  };
}

/**
 * Merge optional independent facial channels (brows, eyes, mouth) over base expression.
 */
function composeChannels(base, { brows, eyes, mouth, tears } = {}) {
  const out = { ...base };
  if (brows) {
    const src = resolveExpr(brows);
    out.browY = src.browY;
    out.browTiltL = src.browTiltL;
    out.browTiltR = src.browTiltR;
  }
  if (eyes) {
    const src = resolveExpr(eyes);
    out.eyeScaleX = src.eyeScaleX;
    out.eyeScaleY = src.eyeScaleY;
    if (src.isSleep !== undefined) out.isSleep = src.isSleep;
  }
  if (mouth) {
    const src = resolveExpr(mouth);
    out.mouthMode = src.mouthMode;
    out.mouthScaleX = src.mouthScaleX;
    out.mouthScaleY = src.mouthScaleY;
    out.isTalk = Boolean(src.isTalk);
  }
  if (tears !== undefined) {
    out.tears = typeof tears === 'boolean' ? (tears ? 1 : 0) : clamp01(tears);
  }
  return out;
}

export function applyExpression(
  faceRig,
  exprOrName,
  t = 0,
  {
    autoBlink = true,
    lookX,
    lookY,
    gazeX,
    gazeY,
    talkAmount,
    blinkOffset = 0.7,
    stillness = 1.0,
    headTiltWeight = 1.0,
    brows,
    eyes,
    mouth,
    tears,
  } = {}
) {
  const rawBase = resolveExpr(exprOrName);
  const expr = composeChannels(rawBase, { brows, eyes, mouth, tears });

  // Unified gaze contract: lookX/lookY preferred, gazeX/gazeY accepted as aliases
  const inX = lookX !== undefined ? lookX : gazeX ?? 0;
  const inY = lookY !== undefined ? lookY : gazeY ?? 0;
  const micro = Math.max(0, Math.min(1, stillness));

  const isClosedPreset = expr.isSleep || expr.eyeScaleY <= 0.14;
  const blink = autoBlink && !isClosedPreset ? blinkFactorAt(t, 3.2, blinkOffset) * (micro > 0.05 ? 1 : 0) : 0;
  const eyeY = Math.max(0.08, expr.eyeScaleY * (1 - blink * 0.92));

  const gx = Math.max(-0.014, Math.min(0.014, inX * 0.014));
  const gy = Math.max(-0.011, Math.min(0.011, inY * 0.011));

  // Eyes & catchlights
  for (const side of [faceRig.leftEye, faceRig.rightEye]) {
    side.group.scale.set(expr.eyeScaleX, eyeY, 1);
    side.group.position.x = side.baseX + gx;
    side.group.position.y = side.baseY + gy;
    if (side.catchlight) side.catchlight.visible = eyeY > 0.25;
  }

  // Eyelid blink / sleep arcs (slightly calmer curve when sleeping)
  const showLid = eyeY <= 0.22;
  if (faceRig.leftBlinkLid) {
    faceRig.leftBlinkLid.visible = showLid;
    faceRig.leftBlinkLid.position.y = faceRig.leftEye.baseY + (expr.isSleep ? -0.008 : -0.005);
    faceRig.leftBlinkLid.scale.y = expr.isSleep ? 0.65 : 1.0;
  }
  if (faceRig.rightBlinkLid) {
    faceRig.rightBlinkLid.visible = showLid;
    faceRig.rightBlinkLid.position.y = faceRig.rightEye.baseY + (expr.isSleep ? -0.008 : -0.005);
    faceRig.rightBlinkLid.scale.y = expr.isSleep ? 0.65 : 1.0;
  }

  // Optional tear drops for crying / emotional beats
  const tearAmt = expr.tears ?? 0;
  if (faceRig.tears) {
    for (let i = 0; i < faceRig.tears.length; i++) {
      const drop = faceRig.tears[i];
      drop.visible = tearAmt > 0.15;
      if (drop.visible) {
        const flow = (t * 0.55 + i * 0.45) % 1;
        drop.position.y = drop.userData.baseY - flow * 0.032 * micro;
        const sc = 0.72 + 0.35 * tearAmt;
        drop.scale.setScalar(sc * (1 - flow * 0.25 * micro));
      }
    }
  }

  // Eyebrows (subtle drift gated by stillness)
  const browDrift = micro * Math.sin(t * 1.4 + blinkOffset * 3.1) * 0.0018;
  faceRig.leftBrow.position.y = faceRig.browBaseY + expr.browY + browDrift;
  faceRig.rightBrow.position.y = faceRig.browBaseY + expr.browY + browDrift;
  faceRig.leftBrow.rotation.z = faceRig.leftBrowBaseRot + expr.browTiltL;
  faceRig.rightBrow.rotation.z = faceRig.rightBrowBaseRot + expr.browTiltR;

  // Mouth modes — auto-drive syllable cadence when expr is 'talk' even if talkAmount omitted
  const talkActive =
    talkAmount !== undefined ? talkAmount : expr.isTalk || exprOrName === 'talk' ? 1.0 : 0.0;
  const cadence = talkActive > 0 ? talkCadenceAt(t, blinkOffset * 5.0) : { open: 0, wide: 1, useSmileOpen: false };
  const talkWave = cadence.open * talkActive;

  let mode = expr.mouthMode;
  if (talkActive > 0.05) {
    if (talkWave > 0.28) mode = 'o';
    else if (cadence.useSmileOpen) mode = 'laugh';
    else mode = expr.mouthMode === 'o' ? 'smile' : expr.mouthMode;
  }

  faceRig.smileMesh.visible = mode === 'smile';
  faceRig.laughGroup.visible = mode === 'laugh';
  faceRig.oMouthGroup.visible = mode === 'o';

  if (mode === 'smile') {
    const sy = talkActive > 0.05 ? Math.max(0.28, expr.mouthScaleY * 0.65) : expr.mouthScaleY;
    faceRig.smileMesh.scale.set(expr.mouthScaleX, sy, 1);
  } else if (mode === 'laugh') {
    const sy = talkActive > 0.05 ? 0.42 + talkWave * 0.48 : expr.mouthScaleY;
    faceRig.laughGroup.scale.set(expr.mouthScaleX * cadence.wide * 0.92, sy, 1);
  } else if (mode === 'o') {
    const sy = talkActive > 0.05 ? 0.34 + talkWave * 0.98 : expr.mouthScaleY;
    const sx = talkActive > 0.05 ? expr.mouthScaleX * cadence.wide : expr.mouthScaleX;
    faceRig.oMouthGroup.scale.set(sx, sy, 1);
  }

  if (faceRig.headGroup) {
    faceRig.headGroup.scale.set(1 / Math.sqrt(expr.headSquash), expr.headSquash, 1 / Math.sqrt(expr.headSquash));
    // Compose headTilt deterministically with pose headRoll stored in userData.poseHeadZ
    const baseZ = faceRig.headGroup.userData.poseHeadZ ?? 0;
    faceRig.headGroup.rotation.z = baseZ + (expr.headTilt || 0) * headTiltWeight;
  }
}
