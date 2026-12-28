# Storybook Toon Stickman — Continuous Camera Choreography Guide

Engine-agnostic choreography rules and math for `lib/camera.js`, adapted from the continuous drone grammar of `Stick3D-Pack-v5` for vertical `9:16` Three.js shorts.

---

## 1. The Zero-Cut Continuous Setting Law

- **Within one setting, use ZERO cuts.** Fly the camera continuously through a large, connected 3D world (`~34m × 44m` or larger) so the viewer experiences genuine depth parallax, spatial continuity, and kinetic momentum.
- **Cut ONLY between totally different settings.** Model each setting as its own `segment` array inside `createCameraTrack({ segments, actors, anchors })`. Catmull-Rom never interpolates across segment boundaries, and finite-difference `speed` / `whipBlurPx` clamp strictly inside the active segment so cuts never emit fake blur spikes.
- **Never strand a hero in a void.** Every drone angle—including `180°` orbits and high crane rises—must see continuous terrain, architecture, foliage, hills, and sky horizon with zero clipped world edges.

---

## 2. 9:16 Vertical Coverage Math

Compute visible world meters at distance `dist` and vertical FOV `fovDeg` (`aspect = 9/16 = 0.5625`):

```js
import { coverageAt } from './lib/camera.js';
const { vertical, horizontal } = coverageAt(dist, fovDeg, 9 / 16);
// vertical   = 2 * dist * tan(fovDeg / 2)
// horizontal = 0.5625 * vertical
```

| Shot Purpose | Dist (`m`) | FOV (`°`) | Vertical Span (`m`) | Horizontal Span (`m`) | Hero (`1.85m`) Height % |
| --- | --- | --- | --- | --- | --- |
| Tight Reaction | `2.6` | `40°` | `1.89` | `1.06` | ~98% (crop carefully) |
| Low-Angle Hero Push-In | `3.2` | `42°` | `2.46` | `1.38` | ~75% |
| Hero Medium-Full (Lead) | `4.1` | `46°` | `3.48` | `1.96` | ~53% |
| Orbit / Action Tracking | `4.6` | `48°` | `4.09` | `2.30` | ~45% |
| Two-Actor Dialogue (`2.2m` apart) | `5.4` | `54°` | `5.51` | `3.10` | ~34% |
| Village Establishing / Crane | `14.0` | `56°` | `14.89` | `8.38` | ~12% (full valley) |

**Rule of Thumb:**
- Single hero medium: `3.5–5.0m @ 40°–50°` → hero occupies `35%–55%` of vertical height.
- Two actors `2.2m` apart: `>= 5.0m @ 54°–60°` so both silhouettes breathe inside the narrow `9:16` width.

---

## 3. Continuous Shot Vocabulary

Chain these moves fluidly inside a single unbroken segment:

1. **Macro Landmark Reveal (`0.0–2.2s`):** Open close on a hero landmark in motion (e.g., spinning windmill sails high on a sunlit ridge), then pull back gently to unveil the valley below.
2. **High Drone Swoop / Descent (`2.2–4.5s`):** Bank softly (`roll ≈ ±0.025 rad`) descending down a clear corridor between rooftops onto the village lane, smoothly transferring the `look` target onto `actor('hero', ...)`.
3. **Lead-Follow Walk Tracking (`4.5–7.5s`):** Lock both `pos` and `look` onto `actor('hero', [dx, dy, dz])` so the drone tracks forward at exact character speed with zero lag.
4. **180° / 360° Parallax Orbit:** Sweep smoothly across angles around the walking hero (e.g., front-left → front-center → side-right) while cottages, fences, and wildflowers glide behind him. Keep the face oriented toward the viewer during key dialogue/expression beats (`talk`, `wink`, `joyClosed`).
5. **Low-Angle Dynamic Pass (`7.5–9.8s`):** Skim safely above ground cover (`y ≈ 0.85–1.05m`) for energetic reaction beats (`surprised`, `determined`) against the towering background silhouette.
6. **Epic Finale Crane Rise (`9.8–12.0s`):** Ascend smoothly up and back (`y: 1m → 9.5m`) revealing the entire sunlit valley—hero waving below, cottages, square, and landmark ridge—all in one continuous take.

---

## 4. Anti-Overshoot & Readability Rules

- **Duplicate Hold Keys (`0.3–0.5s`):** Place two matching keys `0.3–0.5s` apart before/after a huge swing. `lib/camera.js` zeroes endpoint tangents on coincident hold keys so pauses stay rock-solid and never rubber-band.
- **Centripetal Catmull-Rom + Tangent Clamp:** `createCameraTrack` uses centripetal chord weighting (`alpha = 0.5`) in exact-keyframe Hermite form with clamped tangents, preventing wild arcs on unequal keyframe intervals.
- **Safe Lens & Banking Limits:** Keep `fov` clamped to `[24°, 70°]` and subtle drone roll to `|roll| <= 0.045 rad` (`~2.6°`).
- **Ground Clearance:** Keep `pos.y - groundHeight(x, z) >= 0.35m` (aim for `>= 0.4m` over wildflowers and fences).
- **Zero Obstruction:** Never fly through cottage walls, roofs, fences, windmill towers, or tree canopies. Pass major meshes into `auditCameraTrack({ occluders })`.
- **Avoid Multi-Second Extreme Face Close-Ups:** Reserve tight crops (`> 75%` height) for quick `< 1.0s` punch beats or dedicated expression QA showcases; keep narrative shots readable with environmental context.

---

## 5. Quick Integration Pattern

```js
import {
  actor,
  anchor,
  createCameraTrack,
  applyCamera,
  auditCameraTrack,
} from '../skills/storybook-toon-stickman/lib/camera.js';

const track = createCameraTrack({
  actors: { hero: (t) => heroPosAt(t) },
  anchors: { windmill: [-0.35, 0, -16.8], square: [0, 0, 3.8] },
  segments: [
    [
      [0.0, anchor('windmill', [2.1, 6.9, 5.2]), anchor('windmill', [0, 5.7, 1.1]), 44, 0.0],
      [2.2, anchor('windmill', [-0.6, 6.6, 8.8]), actor('hero', [0, 1.35, -1.2]), 50, 0.025],
      [4.5, actor('hero', [-3.1, 1.65, 2.0]), actor('hero', [0, 1.15, 0]), 46, -0.015],
      [12.0, actor('hero', [-0.9, 9.2, 13.8]), [0, 2.2, -6.5], 56, 0.0],
    ],
  ],
});

// Inside renderAt(t):
const camState = applyCamera(camera, track.camAt(t));

// Optional QA audit:
const report = auditCameraTrack({
  track,
  scene,
  THREE,
  camera,
  subjectAt: heroPosAt,
  occluders: [windmillGroup, ...cottageGroups, ...treeGroups],
  groundHeightFn: groundHeight,
});
```
