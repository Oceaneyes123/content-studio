// Pure scene-audit helper. No timing mutation, browser dependency, or visual approval.
const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const finiteVector = (a, n) => Array.isArray(a) && a.length === n && a.every(Number.isFinite);
const angle = (a, b) => {
  const dot = a.reduce((sum, v, i) => sum + v * b[i], 0) / (Math.hypot(...a) * Math.hypot(...b));
  return 2 * Math.acos(Math.min(1, Math.abs(dot)));
};
const validCamera = f => finiteVector(f?.position, 3) && finiteVector(f?.quaternion, 4) &&
  Math.hypot(...f.quaternion) > 0 && Number.isFinite(f.fov) && f.fov > 0 && f.fov < 180;
const cameraDelta = (a, b) => ({
  position: distance(a.position, b.position),
  rotation: angle(a.quaternion, b.quaternion),
  fov: Math.abs(a.fov - b.fov),
});
const sameCamera = (a, b, tolerance) => {
  const d = cameraDelta(a, b);
  return d.position <= tolerance.position && d.rotation <= tolerance.rotation && d.fov <= tolerance.fov;
};
const stateOf = f => JSON.stringify([f.id, f.position, f.quaternion, f.fov, f.visible, f.poses, f.qaState]);
const tolerances = { position: 1e-5, rotation: 1e-5, fov: 1e-4 };

/**
 * Audit the actual scene across every shot intersecting the first seconds.
 * sampleAt(t) returns {id, position, quaternion, fov, visible?, poses?, qaState?}.
 * checksByShot supplies explicit measured action checks: [{label, test(samples)}].
 * An omitted action check is surfaced as unreviewed, not an automatic pass.
 * A shot with no measurable action may declare [{label, reason}] instead.
 * test returns true or false, never a visual-quality certification.
 */
export function auditOpening({ shots, sampleAt, checksByShot = {}, until = 60, maxStep = 0.25 }) {
  if (!Array.isArray(shots) || !shots.length || typeof sampleAt !== 'function' ||
      !Number.isFinite(until) || until <= 0 || !Number.isFinite(maxStep) || maxStep <= 0 || maxStep > 0.25) {
    throw new TypeError('Expected shots, sampleAt, positive until and maxStep <= 0.25');
  }
  const ids = new Set();
  let end = 0;
  for (const s of shots) {
    if (!s || typeof s.id !== 'string' || !s.id || ids.has(s.id) ||
        !Number.isFinite(s.startSec) || !Number.isFinite(s.endSec) ||
        Math.abs(s.startSec - end) > 1e-4 || s.endSec <= s.startSec) {
      throw new Error('Invalid or discontinuous shot timeline');
    }
    ids.add(s.id);
    end = s.endSec;
  }
  const windowEnd = Math.min(until, end);
  const failures = [], unreviewed = [], cadenceReview = [], shotsReviewed = [];
  const modes = new Set(['LOCKED_EVIDENCE', 'MOTIVATED_MOVE', 'SUBTLE_DRIFT', 'SHOCK_HOLD']);
  for (const s of shots.filter(s => s.startSec < windowEnd)) {
    const span = Math.min(s.endSec, windowEnd) - s.startSec;
    const n = Math.max(4, Math.ceil(span / maxStep));
    // Inset from cut endpoints, since exact end is the next shot.
    const times = Array.from({ length: n + 1 }, (_, i) => s.startSec + span * (0.001 + 0.998 * i / n));
    const frames = [];
    const report = { id: s.id, samples: times.length, mode: s.camera?.mode };
    shotsReviewed.push(report);
    if (span > (s.startSec < 10 ? 3 : 5)) cadenceReview.push({ id: s.id, seconds: Number(span.toFixed(3)), reason: 'Check for a meaningful visual change inside the shot or an intentional hold' });
    try {
      for (const t of times) {
        // Snapshot now; some engines reuse mutable diagnostic objects.
        const raw = sampleAt(t);
        if (raw?.id !== s.id || !validCamera(raw)) throw new Error('wrong shot or non-finite camera');
        frames.push(JSON.parse(JSON.stringify(raw)));
      }
      const mid = Math.floor(frames.length / 2);
      const repeated = sampleAt(times[mid]);
      if (!validCamera(repeated) || stateOf(repeated) !== stateOf(frames[mid])) {
        failures.push({ id: s.id, code: 'NONDETERMINISTIC_SEEK' });
      }
      if (!modes.has(s.camera?.mode)) {
        failures.push({ id: s.id, code: 'CAMERA_MODE_MISSING_OR_UNKNOWN' });
      } else if (['LOCKED_EVIDENCE', 'SHOCK_HOLD'].includes(s.camera.mode)) {
        if (frames.some(f => !sameCamera(frames[0], f, tolerances))) {
          failures.push({ id: s.id, code: s.camera.mode === 'LOCKED_EVIDENCE' ? 'EVIDENCE_CAMERA_DRIFT' : 'SHOCK_CAMERA_DRIFT' });
        }
        if (!(s.camera.reason || s.camera.direction)?.trim()) {
          unreviewed.push({ id: s.id, reason: 'Intentional hold needs a story reason' });
        }
      } else {
        // A small intentional ease is fine; a stationary shot or sustained freeze is not.
        let stillStart = 0;
        let longest = 0;
        for (let i = 1; i < frames.length; i++) {
          if (!sameCamera(frames[stillStart], frames[i], tolerances)) stillStart = i;
          else longest = Math.max(longest, times[i] - times[stillStart]);
        }
        report.longestStillSeconds = Number(longest.toFixed(3));
        if (frames.every(f => sameCamera(frames[0], f, tolerances)) || longest >= 1) {
          failures.push({ id: s.id, code: 'UNINTENDED_CAMERA_FREEZE', seconds: report.longestStillSeconds });
        }
      }
      const checks = checksByShot[s.id];
      if (!Array.isArray(checks) || !checks.length) {
        unreviewed.push({ id: s.id, reason: 'No shot-specific action/support/prop check declared' });
      } else for (const check of checks) {
        if (typeof check?.label !== 'string' || !check.label.trim()) {
          failures.push({ id: s.id, code: 'INVALID_ACTION_CHECK' });
        } else if (typeof check.test === 'function') {
          try {
            if (check.test(frames, times, s) !== true) failures.push({ id: s.id, code: 'ACTION_CHECK_FAILED', label: check.label });
          } catch (error) {
            failures.push({ id: s.id, code: 'ACTION_CHECK_ERROR', label: check.label, message: String(error) });
          }
        } else if (typeof check.reason === 'string' && check.reason.trim()) {
          unreviewed.push({ id: s.id, reason: check.reason, label: check.label });
        } else failures.push({ id: s.id, code: 'INVALID_ACTION_CHECK', label: check.label });
      }
    } catch (error) {
      failures.push({ id: s.id, code: 'SAMPLE_FAILURE', message: String(error) });
    }
  }
  return { windowEnd, shotsReviewed, failures, unreviewed, cadenceReview, numericPassed: failures.length === 0,
    visualReviewRequired: true };
}
