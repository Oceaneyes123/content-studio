import { clamp, easeInOutCubic, easeOutCubic, smoothstep } from "./math.js";
import { ordered } from "./events.js";
export const verticalFov = (mm, aspect) =>
  (360 / Math.PI) * Math.atan(18 / (mm * aspect));
function sample(s, t) {
  const dt = Math.max(0, t - s.start),
    u = (s.ease ?? ((x) => x))(clamp(dt / (s.duration ?? 8), 0, 1));
  function point(key, path, delta) {
    const a = typeof s[key] === "function" ? s[key](t) : s[key];
    return path
      ? path.getPointAt(u).toArray()
      : a.map((x, i) => x + u * (delta?.[i] ?? 0));
  }
  return [
    ...point("pos", s.path, s.drift),
    ...point("target", s.targetPath, s.targetDrift),
    s.fov ?? 40,
    s.roll ?? 0,
    s.focus ?? 1,
  ];
}
export function evaluateCameraShots(shots, t, camera, shakes = []) {
  if (!shots.length) return;
  ordered(shots);
  const i = Math.max(
      0,
      shots.findLastIndex((s) => s.start <= t),
    ),
    s = shots[i],
    d = s.transDur ?? (s.trans === "whip" ? 0.35 : 0.85);
  const v = sample(s, t);
  if (i && s.trans !== "cut" && d > 0 && t < s.start + d) {
    const k = (
      s.enterEase ?? (s.trans === "whip" ? easeOutCubic : easeInOutCubic)
    )((t - s.start) / d);
    sample(shots[i - 1], s.start).forEach(
      (x, j) => (v[j] = x + (v[j] - x) * k),
    );
  }
  for (const q of shakes)
    if (t >= q.start && t < q.end) {
      const a = (q.amp ?? 0.06) * (1 - smoothstep(q.start, q.end, t)),
        p = t * (q.freq ?? 55);
      v[0] += a * Math.sin(p);
      v[1] += a * Math.cos(p * 1.13);
    }
  camera.position.set(...v.slice(0, 3));
  camera.lookAt(...v.slice(3, 6));
  camera.rotation.z += v[7];
  camera.focus = v[8];
  if (camera.fov !== v[6]) {
    camera.fov = v[6];
    camera.updateProjectionMatrix();
  }
}
