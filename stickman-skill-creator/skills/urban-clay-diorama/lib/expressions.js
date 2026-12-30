/**
 * Urban Clay Diorama — Deterministic Facial Expression Engine.
 * 8 presets matching us1/us2 clay faces:
 *   neutral, happy, laugh, talk, focused, surprised, sad, blink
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
    mouthScaleY: 0.6,
    headSquash: 1.0,
    headTilt: 0.0,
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
  },
  laugh: {
    eyeScaleX: 1.0,
    eyeScaleY: 0.92,
    browY: 0.022,
    browTiltL: 0.12,
    browTiltR: -0.12,
    mouthMode: 'laugh',
    mouthScaleX: 1.08,
    mouthScaleY: 1.05,
    headSquash: 1.03,
    headTilt: 0.05,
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
  },
  focused: {
    eyeScaleX: 1.0,
    eyeScaleY: 0.9,
    browY: -0.012,
    browTiltL: -0.16,
    browTiltR: 0.16,
    mouthMode: 'smile',
    mouthScaleX: 0.72,
    mouthScaleY: 0.35,
    headSquash: 0.99,
    headTilt: -0.02,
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
  },
  blink: {
    eyeScaleX: 1.0,
    eyeScaleY: 0.1,
    browY: -0.004,
    browTiltL: 0.0,
    browTiltR: 0.0,
    mouthMode: 'smile',
    mouthScaleX: 0.95,
    mouthScaleY: 0.75,
    headSquash: 1.0,
    headTilt: 0.0,
  },
};

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

export function blendExpression(from, to, alpha = 0) {
  const a = typeof from === 'string' ? EXPRESSIONS[from] || EXPRESSIONS.neutral : from;
  const b = typeof to === 'string' ? EXPRESSIONS[to] || EXPRESSIONS.neutral : to;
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
  };
}

export function evaluateExpressionTimeline(keyframes, t = 0) {
  if (!Array.isArray(keyframes) || keyframes.length === 0) return EXPRESSIONS.neutral;
  if (t <= keyframes[0].t) return EXPRESSIONS[keyframes[0].expr] || EXPRESSIONS.neutral;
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
  return EXPRESSIONS[last.expr] || EXPRESSIONS.neutral;
}

/**
 * Deterministic auto-blink pulse (0 = open, 1 = closed).
 */
function blinkFactorAt(t, period = 3.2, offset = 0.7) {
  const phase = (t + offset) % period;
  if (phase > 0.14) return 0;
  return Math.sin((phase / 0.14) * Math.PI);
}

export function applyExpression(
  faceRig,
  exprOrName,
  t = 0,
  { autoBlink = true, lookX = 0, lookY = 0, talkAmount = 0, blinkOffset = 0.7 } = {}
) {
  const expr = typeof exprOrName === 'string' ? EXPRESSIONS[exprOrName] || EXPRESSIONS.neutral : exprOrName;
  const blink = autoBlink ? blinkFactorAt(t, 3.2, blinkOffset) : 0;
  const eyeY = Math.max(0.08, expr.eyeScaleY * (1 - blink * 0.92));

  const gx = Math.max(-0.012, Math.min(0.012, lookX * 0.012));
  const gy = Math.max(-0.01, Math.min(0.01, lookY * 0.01));

  // Eyes & catchlights
  for (const side of [faceRig.leftEye, faceRig.rightEye]) {
    side.group.scale.set(expr.eyeScaleX, eyeY, 1);
    side.group.position.x = side.baseX + gx;
    side.group.position.y = side.baseY + gy;
    if (side.catchlight) side.catchlight.visible = eyeY > 0.25;
  }

  // Eyelid blink arcs
  const showLid = eyeY <= 0.22;
  faceRig.leftBlinkLid.visible = showLid;
  faceRig.rightBlinkLid.visible = showLid;

  // Eyebrows
  faceRig.leftBrow.position.y = faceRig.browBaseY + expr.browY;
  faceRig.rightBrow.position.y = faceRig.browBaseY + expr.browY;
  faceRig.leftBrow.rotation.z = faceRig.leftBrowBaseRot + expr.browTiltL;
  faceRig.rightBrow.rotation.z = faceRig.rightBrowBaseRot + expr.browTiltR;

  // Mouth modes
  const talkWave = talkAmount > 0 ? (0.6 + 0.4 * Math.sin(t * 14.5)) * talkAmount : 0;
  const mode = talkWave > 0.35 ? 'o' : expr.mouthMode;

  faceRig.smileMesh.visible = mode === 'smile';
  faceRig.laughGroup.visible = mode === 'laugh';
  faceRig.oMouthGroup.visible = mode === 'o';

  if (mode === 'smile') {
    faceRig.smileMesh.scale.set(expr.mouthScaleX, expr.mouthScaleY, 1);
  } else if (mode === 'laugh') {
    faceRig.laughGroup.scale.set(expr.mouthScaleX, expr.mouthScaleY, 1);
  } else if (mode === 'o') {
    const sy = talkWave > 0.35 ? 0.55 + talkWave * 0.85 : expr.mouthScaleY;
    faceRig.oMouthGroup.scale.set(expr.mouthScaleX, sy, 1);
  }

  if (faceRig.headGroup) {
    faceRig.headGroup.scale.set(1 / Math.sqrt(expr.headSquash), expr.headSquash, 1 / Math.sqrt(expr.headSquash));
  }
}
