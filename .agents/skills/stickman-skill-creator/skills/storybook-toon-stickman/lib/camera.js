/**
 * Storybook Toon Stickman — Continuous Drone Camera Choreography Engine.
 *
 * Engine-agnostic, deterministic, seek-safe spline camera inspired by Stick3D-Pack-v5's
 * continuous-take philosophy:
 *   - Within a single setting, use ONE unbroken segment (zero cuts).
 *   - Use multiple segments ONLY when cutting between totally different settings.
 *   - Supports dynamic actor(name, offset) and anchor(name, offset) tokens resolved at time `t`.
 *   - Anti-overshoot centripetal Catmull-Rom interpolation with safe hold handling.
 *   - Stateless finite-difference speed & whip-blur estimation clamped within the active segment.
 *   - 9:16 vertical coverage math helper and deterministic readability/obstruction audit.
 */

const EPS = 1e-5;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function toVec3(v) {
  if (Array.isArray(v)) {
    return [Number(v[0]) || 0, Number(v[1]) || 0, Number(v[2]) || 0];
  }
  if (v && typeof v === 'object') {
    return [Number(v.x) || 0, Number(v.y) || 0, Number(v.z) || 0];
  }
  return [0, 0, 0];
}

function add3(a, b) {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function sub3(a, b) {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function scale3(a, s) {
  return [a[0] * s, a[1] * s, a[2] * s];
}

function dist3(a, b) {
  return Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
}

function lerp3(a, b, u) {
  return [
    a[0] + (b[0] - a[0]) * u,
    a[1] + (b[1] - a[1]) * u,
    a[2] + (b[2] - a[2]) * u,
  ];
}

function smoothstep(u) {
  const c = clamp(u, 0, 1);
  return c * c * (3 - 2 * c);
}

/**
 * Dynamic actor target token: tracks actors[name](t) + offset in world axes.
 * @param {string} name
 * @param {[number, number, number]} [offset=[0, 0, 0]]
 */
export function actor(name, offset = [0, 0, 0]) {
  return { kind: 'actor', name, offset: toVec3(offset) };
}

/**
 * Named world anchor token: tracks anchors[name] + offset in world axes.
 * @param {string} name
 * @param {[number, number, number]} [offset=[0, 0, 0]]
 */
export function anchor(name, offset = [0, 0, 0]) {
  return { kind: 'anchor', name, offset: toVec3(offset) };
}

/**
 * Resolve a raw [x,y,z], actor(), anchor(), or callback(t) token at timestamp `t`.
 */
export function resolveTarget(spec, t, actors = {}, anchors = {}) {
  if (typeof spec === 'function') {
    return toVec3(spec(t));
  }
  if (spec && typeof spec === 'object' && !Array.isArray(spec)) {
    if (spec.kind === 'actor') {
      const fn = actors[spec.name];
      if (typeof fn !== 'function') {
        throw new Error(`Camera track missing actor resolver '${spec.name}'`);
      }
      return add3(toVec3(fn(t)), spec.offset || [0, 0, 0]);
    }
    if (spec.kind === 'anchor') {
      const ref = anchors[spec.name];
      if (ref === undefined) {
        throw new Error(`Camera track missing world anchor '${spec.name}'`);
      }
      const base = typeof ref === 'function' ? ref(t) : ref;
      return add3(toVec3(base), spec.offset || [0, 0, 0]);
    }
  }
  return toVec3(spec);
}

/**
 * Normalize a keyframe tuple `[t, pos, look, fov?, roll?]` or object form.
 */
function normalizeKey(raw, defaultFov = 42) {
  if (Array.isArray(raw)) {
    return {
      t: Number(raw[0]) || 0,
      pos: raw[1],
      look: raw[2],
      fov: raw[3] !== undefined ? Number(raw[3]) : defaultFov,
      roll: raw[4] !== undefined ? Number(raw[4]) : 0,
    };
  }
  return {
    t: Number(raw.t) || 0,
    pos: raw.pos,
    look: raw.look,
    fov: raw.fov !== undefined ? Number(raw.fov) : defaultFov,
    roll: raw.roll !== undefined ? Number(raw.roll) : 0,
  };
}

/**
 * Normalize segments array. Accepts:
 *   - `[ [k0, k1, ...], [k2, k3, ...] ]`
 *   - `[ { keys: [...] }, ... ]`
 *   - flat `keys: [k0, k1, ...]` shorthand
 */
function normalizeSegments(segments, keys, defaultFov) {
  const rawList = Array.isArray(segments) && segments.length > 0
    ? segments
    : Array.isArray(keys) && keys.length > 0
    ? [keys]
    : [];

  if (rawList.length === 0) {
    throw new Error('createCameraTrack requires at least one non-empty segment of keys');
  }

  return rawList.map((seg, idx) => {
    const arr = Array.isArray(seg) ? seg : seg?.keys;
    if (!Array.isArray(arr) || arr.length === 0) {
      throw new Error(`Camera segment ${idx} must contain at least one keyframe`);
    }
    const sorted = arr
      .map((k) => normalizeKey(k, defaultFov))
      .sort((a, b) => a.t - b.t);
    return {
      name: !Array.isArray(seg) && seg?.name ? String(seg.name) : `segment-${idx}`,
      keys: sorted,
      startT: sorted[0].t,
      endT: sorted[sorted.length - 1].t,
    };
  }).sort((a, b) => a.startT - b.startT);
}

/**
 * Anti-overshoot centripetal Catmull-Rom interpolation in cubic Hermite form.
 * - Hits P1 at u=0 and P2 at u=1 exactly (sync-safe with keyframe timestamps).
 * - Uses centripetal chord weighting (alpha = 0.5) to prevent wide swing overshoot.
 * - Zeroes endpoint tangents cleanly on coincident hold keys so holds stay dead flat
 *   and ease smoothly without ballooning out of or into pauses.
 */
function evalCentripetalVec3(p0, p1, p2, p3, u, tensionScale = 1.0) {
  const d1 = dist3(p1, p2);
  if (d1 < EPS) {
    return lerp3(p1, p2, u);
  }
  const d0 = dist3(p0, p1);
  const d2 = dist3(p2, p3);

  const dt1 = Math.sqrt(d1);
  const hasPrev = d0 >= EPS;
  const hasNext = d2 >= EPS;

  let m1;
  if (!hasPrev) {
    m1 = [0, 0, 0];
  } else {
    const dt0 = Math.sqrt(d0);
    const raw = add3(
      sub3(scale3(sub3(p1, p0), 1 / dt0), scale3(sub3(p2, p0), 1 / (dt0 + dt1))),
      scale3(sub3(p2, p1), 1 / dt1)
    );
    m1 = scale3(raw, dt1 * tensionScale);
  }

  let m2;
  if (!hasNext) {
    m2 = [0, 0, 0];
  } else {
    const dt2 = Math.sqrt(d2);
    const raw = add3(
      sub3(scale3(sub3(p2, p1), 1 / dt1), scale3(sub3(p3, p1), 1 / (dt1 + dt2))),
      scale3(sub3(p3, p2), 1 / dt2)
    );
    m2 = scale3(raw, dt1 * tensionScale);
  }

  // Clamp excessive tangent length to avoid any loop/overshoot on extreme speed changes
  const maxTan = d1 * 2.2;
  const l1 = Math.hypot(m1[0], m1[1], m1[2]);
  if (l1 > maxTan) m1 = scale3(m1, maxTan / l1);
  const l2 = Math.hypot(m2[0], m2[1], m2[2]);
  if (l2 > maxTan) m2 = scale3(m2, maxTan / l2);

  const u2 = u * u;
  const u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1;
  const h10 = u3 - 2 * u2 + u;
  const h01 = -2 * u3 + 3 * u2;
  const h11 = u3 - u2;

  return [
    h00 * p1[0] + h10 * m1[0] + h01 * p2[0] + h11 * m2[0],
    h00 * p1[1] + h10 * m1[1] + h01 * p2[1] + h11 * m2[1],
    h00 * p1[2] + h10 * m1[2] + h01 * p2[2] + h11 * m2[2],
  ];
}

/**
 * Monotone-safe scalar interpolation for FOV and camera roll.
 */
function evalScalarSafe(v0, v1, v2, v3, u, dtPrev, dtCurr, dtNext) {
  const delta = v2 - v1;
  if (Math.abs(delta) < EPS) return v1;

  const sCurr = delta / Math.max(EPS, dtCurr);
  let m1 = sCurr;
  let m2 = sCurr;

  if (dtPrev > EPS) {
    const sPrev = (v1 - v0) / dtPrev;
    m1 = sPrev * sCurr <= 0 ? 0 : (sPrev + sCurr) * 0.5;
    if (Math.abs(m1) > 3 * Math.abs(sCurr)) m1 = Math.sign(m1) * 3 * Math.abs(sCurr);
  } else {
    m1 = 0;
  }

  if (dtNext > EPS) {
    const sNext = (v3 - v2) / dtNext;
    m2 = sCurr * sNext <= 0 ? 0 : (sCurr + sNext) * 0.5;
    if (Math.abs(m2) > 3 * Math.abs(sCurr)) m2 = Math.sign(m2) * 3 * Math.abs(sCurr);
  } else {
    m2 = 0;
  }

  // Convert time-derivatives to u-derivatives
  m1 *= dtCurr;
  m2 *= dtCurr;

  const u2 = u * u;
  const u3 = u2 * u;
  return (
    (2 * u3 - 3 * u2 + 1) * v1 +
    (u3 - 2 * u2 + u) * m1 +
    (-2 * u3 + 3 * u2) * v2 +
    (u3 - u2) * m2
  );
}

/**
 * Create a deterministic continuous drone camera track.
 *
 * @param {object} config
 * @param {Array} [config.segments] - Array of setting segments; each segment has zero cuts.
 * @param {Array} [config.keys] - Shorthand for a single continuous segment.
 * @param {object} [config.actors={}] - Map of `{ name: (t) => [x,y,z] }`.
 * @param {object} [config.anchors={}] - Map of `{ name: [x,y,z] | (t) => [x,y,z] }`.
 * @param {number} [config.fovMin=24]
 * @param {number} [config.fovMax=70]
 * @param {number} [config.defaultFov=42]
 * @param {number} [config.maxRoll=0.045] - Maximum banking roll in radians.
 * @param {number} [config.tension=0.5] - 0.5 = centripetal Catmull-Rom; higher = tighter corners.
 * @param {number} [config.whipBlurStart=8.0] - Speed (m/s) where subtle whip-blur begins.
 * @param {number} [config.whipBlurMaxPx=12]
 */
export function createCameraTrack({
  segments,
  keys,
  actors = {},
  anchors = {},
  fovMin = 24,
  fovMax = 70,
  defaultFov = 42,
  maxRoll = 0.045,
  tension = 0.5,
  whipBlurStart = 8.0,
  whipBlurMaxPx = 12,
} = {}) {
  const normSegments = normalizeSegments(segments, keys, defaultFov);
  const tensionScale = clamp(1.0 - (tension - 0.5), 0.1, 1.25);

  function findSegmentIndex(t) {
    if (normSegments.length === 1 || t <= normSegments[0].startT) return 0;
    for (let i = 0; i < normSegments.length; i++) {
      const seg = normSegments[i];
      const next = normSegments[i + 1];
      if (!next || t < next.startT) return i;
      if (t <= seg.endT && t < next.startT) return i;
    }
    return normSegments.length - 1;
  }

  function sampleSegmentRaw(seg, t) {
    const ks = seg.keys;
    const n = ks.length;
    const clampedT = clamp(t, seg.startT, seg.endT);

    if (n === 1) {
      return {
        pos: resolveTarget(ks[0].pos, clampedT, actors, anchors),
        look: resolveTarget(ks[0].look, clampedT, actors, anchors),
        fov: clamp(ks[0].fov, fovMin, fovMax),
        roll: clamp(ks[0].roll, -maxRoll, maxRoll),
      };
    }

    let i1 = 0;
    for (let i = 0; i < n - 1; i++) {
      if (clampedT >= ks[i].t) i1 = i;
    }
    const i2 = Math.min(n - 1, i1 + 1);
    const i0 = Math.max(0, i1 - 1);
    const i3 = Math.min(n - 1, i2 + 1);

    const k0 = ks[i0];
    const k1 = ks[i1];
    const k2 = ks[i2];
    const k3 = ks[i3];

    const dtCurr = k2.t - k1.t;
    const u = dtCurr > EPS ? clamp((clampedT - k1.t) / dtCurr, 0, 1) : 0;

    // Resolve all 4 control tokens at the current timestamp `clampedT` so walking actors stay locked
    const p0 = resolveTarget(k0.pos, clampedT, actors, anchors);
    const p1 = resolveTarget(k1.pos, clampedT, actors, anchors);
    const p2 = resolveTarget(k2.pos, clampedT, actors, anchors);
    const p3 = resolveTarget(k3.pos, clampedT, actors, anchors);

    const l0 = resolveTarget(k0.look, clampedT, actors, anchors);
    const l1 = resolveTarget(k1.look, clampedT, actors, anchors);
    const l2 = resolveTarget(k2.look, clampedT, actors, anchors);
    const l3 = resolveTarget(k3.look, clampedT, actors, anchors);

    const pos = evalCentripetalVec3(p0, p1, p2, p3, u, tensionScale);
    const look = evalCentripetalVec3(l0, l1, l2, l3, u, tensionScale);

    const dtPrev = i0 < i1 ? k1.t - k0.t : 0;
    const dtNext = i3 > i2 ? k3.t - k2.t : 0;

    const fov = clamp(evalScalarSafe(k0.fov, k1.fov, k2.fov, k3.fov, u, dtPrev, dtCurr, dtNext), fovMin, fovMax);
    const roll = clamp(evalScalarSafe(k0.roll, k1.roll, k2.roll, k3.roll, u, dtPrev, dtCurr, dtNext), -maxRoll, maxRoll);

    return { pos, look, fov, roll };
  }

  /**
   * Evaluate deterministic camera state + velocity + whip-blur metadata at timestamp `t`.
   */
  function camAt(t = 0) {
    const segIdx = findSegmentIndex(t);
    const seg = normSegments[segIdx];
    const base = sampleSegmentRaw(seg, t);

    // Finite-difference speed strictly clamped inside the active segment (never spans a cut!)
    const h = 0.015;
    const tA = Math.max(seg.startT, t - h);
    const tB = Math.min(seg.endT, t + h);
    const dt = tB - tA;
    let speed = 0;
    if (dt > EPS) {
      const a = sampleSegmentRaw(seg, tA).pos;
      const b = sampleSegmentRaw(seg, tB).pos;
      speed = dist3(a, b) / dt;
    }

    const blurNorm = speed > whipBlurStart ? clamp((speed - whipBlurStart) / 14.0, 0, 1) : 0;
    const whipBlurPx = Number((smoothstep(blurNorm) * whipBlurMaxPx).toFixed(3));

    return {
      pos: base.pos,
      look: base.look,
      fov: base.fov,
      roll: base.roll,
      speed: Number(speed.toFixed(4)),
      whipBlurPx,
      segmentIndex: segIdx,
      segmentName: seg.name,
    };
  }

  return {
    segments: normSegments,
    actors,
    anchors,
    duration: normSegments[normSegments.length - 1].endT,
    camAt,
    applyAt(camera, t) {
      const state = camAt(t);
      return applyCamera(camera, state);
    },
  };
}

/**
 * Apply an evaluated camera state onto a Three.js PerspectiveCamera.
 * Sets position, FOV (+ projection update), lookAt target, and banking roll around forward axis.
 */
export function applyCamera(camera, state) {
  if (!camera || !state) return state;
  camera.position.set(state.pos[0], state.pos[1], state.pos[2]);
  if (typeof state.fov === 'number' && Number.isFinite(state.fov) && camera.fov !== state.fov) {
    camera.fov = state.fov;
    if (typeof camera.updateProjectionMatrix === 'function') {
      camera.updateProjectionMatrix();
    }
  }
  camera.lookAt(state.look[0], state.look[1], state.look[2]);
  if (state.roll) {
    camera.rotateZ(state.roll);
  }
  if (typeof camera.updateMatrixWorld === 'function') {
    camera.updateMatrixWorld(true);
  }
  return state;
}

/**
 * 9:16 vertical (or custom aspect) world-space framing coverage calculator.
 * Returns `{ vertical, horizontal }` in meters visible at distance `dist`.
 */
export function coverageAt(dist, fovDeg = 42, aspect = 9 / 16) {
  const vertical = 2 * dist * Math.tan((fovDeg * Math.PI) / 360);
  const horizontal = vertical * aspect;
  return {
    vertical: Number(vertical.toFixed(4)),
    horizontal: Number(horizontal.toFixed(4)),
    dist,
    fovDeg,
    aspect,
  };
}

/**
 * Deterministic camera readability & obstruction audit across sampled timestamps.
 * Checks:
 *   1. Ground clearance (`pos.y - groundY >= minClearance`)
 *   2. Subject frustum visibility (center inside NDC [-1, 1])
 *   3. Subject screen-height ratio (`[minSubjectHeightRatio, maxSubjectHeightRatio]`)
 *   4. Optional raycast obstruction against `occluders` (walls, windmill, tree trunks)
 */
export function auditCameraTrack({
  track,
  scene,
  THREE,
  camera,
  subjectAt,
  times,
  occluders = [],
  groundHeightFn = null,
  subjectHeight = 1.85,
  minClearance = 0.35,
  minSubjectHeightRatio = 0.08,
  maxSubjectHeightRatio = 0.92,
  occlusionMargin = 0.35,
} = {}) {
  if (!track || typeof track.camAt !== 'function') {
    throw new Error('auditCameraTrack requires a valid track from createCameraTrack()');
  }
  const sampleTimes = Array.isArray(times) && times.length > 0
    ? times
    : Array.from({ length: Math.max(2, Math.round(track.duration * 2) + 1) }, (_, i) => i * 0.5);

  const testCam = camera && THREE
    ? new THREE.PerspectiveCamera(camera.fov, camera.aspect, camera.near, camera.far)
    : THREE
    ? new THREE.PerspectiveCamera(42, 9 / 16, 0.1, 120)
    : null;
  const frustum = THREE ? new THREE.Frustum() : null;
  const projScreenMatrix = THREE ? new THREE.Matrix4() : null;
  const raycaster = THREE && occluders.length > 0 ? new THREE.Raycaster() : null;

  if (scene && typeof scene.updateMatrixWorld === 'function') {
    scene.updateMatrixWorld(true);
  }

  const samples = [];
  const issues = [];
  let minClearanceSeen = Infinity;
  let maxSpeedSeen = 0;

  for (const t of sampleTimes) {
    const state = track.camAt(t);
    const groundY = typeof groundHeightFn === 'function' ? groundHeightFn(state.pos[0], state.pos[2]) : 0;
    const clearance = state.pos[1] - groundY;
    minClearanceSeen = Math.min(minClearanceSeen, clearance);
    maxSpeedSeen = Math.max(maxSpeedSeen, state.speed);

    const sampleIssues = [];
    if (clearance < minClearance) {
      sampleIssues.push({
        type: 'ground-clearance',
        t,
        message: `clearance ${clearance.toFixed(2)}m < min ${minClearance}m`,
      });
    }

    let inFrustum = null;
    let subjectHeightRatio = null;
    let distToSubject = null;
    let occludedBy = null;

    if (typeof subjectAt === 'function' && testCam && THREE) {
      applyCamera(testCam, state);
      projScreenMatrix.multiplyMatrices(testCam.projectionMatrix, testCam.matrixWorldInverse);
      frustum.setFromProjectionMatrix(projScreenMatrix);

      const subj = subjectAt(t);
      let baseArr;
      let h = subjectHeight;
      if (subj && typeof subj === 'object' && !Array.isArray(subj) && subj.base) {
        baseArr = toVec3(subj.base);
        h = subj.height ?? subjectHeight;
      } else {
        baseArr = toVec3(subj);
      }

      const baseV = new THREE.Vector3(baseArr[0], baseArr[1], baseArr[2]);
      const centerV = new THREE.Vector3(baseArr[0], baseArr[1] + h * 0.52, baseArr[2]);
      const topV = new THREE.Vector3(baseArr[0], baseArr[1] + h, baseArr[2]);
      const camV = new THREE.Vector3(state.pos[0], state.pos[1], state.pos[2]);

      distToSubject = camV.distanceTo(centerV);
      inFrustum = frustum.containsPoint(centerV);

      const ndcBase = baseV.clone().project(testCam);
      const ndcTop = topV.clone().project(testCam);
      subjectHeightRatio = Math.abs(ndcTop.y - ndcBase.y) * 0.5;

      if (!inFrustum) {
        sampleIssues.push({
          type: 'out-of-frustum',
          t,
          message: `subject center outside frustum at t=${t.toFixed(2)}s`,
        });
      } else if (subjectHeightRatio < minSubjectHeightRatio) {
        sampleIssues.push({
          type: 'subject-too-small',
          t,
          message: `subject height ratio ${(subjectHeightRatio * 100).toFixed(1)}% < ${(minSubjectHeightRatio * 100).toFixed(1)}%`,
        });
      } else if (subjectHeightRatio > maxSubjectHeightRatio) {
        sampleIssues.push({
          type: 'subject-too-close',
          t,
          message: `subject height ratio ${(subjectHeightRatio * 100).toFixed(1)}% > ${(maxSubjectHeightRatio * 100).toFixed(1)}%`,
        });
      }

      if (raycaster && occluders.length > 0 && distToSubject > occlusionMargin + 0.1) {
        const dir = centerV.clone().sub(camV).normalize();
        raycaster.set(camV, dir);
        raycaster.near = 0.05;
        raycaster.far = Math.max(0.1, distToSubject - occlusionMargin);
        const hits = raycaster.intersectObjects(occluders, true);
        if (hits.length > 0) {
          const hitObj = hits[0].object;
          occludedBy = hitObj.name || hitObj.parent?.name || hitObj.type || 'occluder';
          sampleIssues.push({
            type: 'occluded',
            t,
            message: `ray blocked by '${occludedBy}' at ${hits[0].distance.toFixed(2)}m (subject at ${distToSubject.toFixed(2)}m)`,
          });
        }
      }
    }

    samples.push({
      t: Number(t.toFixed(3)),
      segmentIndex: state.segmentIndex,
      pos: state.pos.map((n) => Number(n.toFixed(3))),
      look: state.look.map((n) => Number(n.toFixed(3))),
      fov: Number(state.fov.toFixed(2)),
      roll: Number(state.roll.toFixed(4)),
      speed: state.speed,
      whipBlurPx: state.whipBlurPx,
      clearance: Number(clearance.toFixed(3)),
      inFrustum,
      subjectHeightRatio: subjectHeightRatio !== null ? Number(subjectHeightRatio.toFixed(3)) : null,
      distToSubject: distToSubject !== null ? Number(distToSubject.toFixed(3)) : null,
      occludedBy,
      issues: sampleIssues,
    });
    issues.push(...sampleIssues);
  }

  return {
    ok: issues.length === 0,
    summary: {
      sampleCount: samples.length,
      issueCount: issues.length,
      segmentCount: track.segments.length,
      minClearance: Number(minClearanceSeen.toFixed(3)),
      maxSpeed: Number(maxSpeedSeen.toFixed(3)),
    },
    samples,
    issues,
  };
}
