---
name: storybook-toon-stickman
description: >-
  Create and animate vertical 9:16 3D stickman scenes for Bakit Nga Ba Pro (bnb-pro)
  in the storybook-toon-stickman visual style (chunky toon-PBR hybrid hero with
  inverted-hull ink outlines, striped boater hat, thin FK noodle limbs, warm Fresnel
  rim light, 8 deterministic facial expressions, 11 career/villager presets, and
  3 lush storybook village sets) using deterministic Three.js inside Remotion.
---

# Storybook Toon Stickman 3D Skill (bnb-pro)

## Standalone workflow

The reference video, shared library and linked implementation are optional. Build a 1.85 m hero facing +Z. Place soles at y=0, a 0.34 m wide rounded tunic between 0.64 and 1.13 m, shoulders at 1.06 m and a cream egg-shaped head between 1.15 and 1.65 m. Use thin rounded limbs of about 0.02 m radius, mitten hands, matte eyes and a broad straw hat with a red band. Add #12131A inverted hulls, warm rim light and ground contact shadow. Set the camera on a smooth timed path with a separate gaze target. Keep terrain, layered buildings and horizon visible around every turn. Travel continuously within a setting, cutting only between different locations. Build neutral, curious, happy and worried poses by varying brows, eyelid openness, gaze and mouth independently. Hold each silhouette long enough to read on a phone. Test the same gesture from opposite seek directions and compare foot contacts and camera framing.

Self-contained copy for `channels/bnb-pro/`. Originated from `stickman-skill-creator/skills/storybook-toon-stickman`.

## Visual Identity
- **Aspect Ratio & FPS:** `9:16` vertical (`720x1280` preview / `1080x1920` production / `1440x2560` 2K export), `30 fps`
- **Character Archetype:** Cartoon-PBR hybrid stickman (`~1.85` units tall) pairing a large porcelain-cream egg head, striped boater hat (or career headgear/hair), chunky tunic, and crisp `#12131A` inverted-hull ink outlines with ultra-thin dark noodle limbs.
- **Full Visual Spec:** See [references/design-spec.md](./references/design-spec.md) for proportions, hex palette, ink-outline and Fresnel rim shaders, all 8 expression presets, 3 lighting/environment moods (**Makulay**, **Malambot ang Ilaw**, **Sunset Fiesta**), camera grammar, and caption typography.

## Reusable Modules (`./lib/`)
- **`lib/index.js`** — Barrel export re-exporting all modules below.
- **`lib/stickman.js`** — `createStorybookStickman`, `createInkMaterial`, `addWithFx`, `createGroundContactAO`, and the standalone `createScene({ THREE, width, height })` vertical slice.
- **`lib/materials.js`** — `createStorybookMaterialLibrary(THREE, { preset, seed })` and `createProceduralEnvMap(THREE, preset)` generating seeded procedural PBR texture sets (`roughStone`, `cobblestone`, `roughBark`, `weatheredWood`, `matteStucco`, `terracottaTile`, `paintedWood`, `leather`, `glazedTerracotta`, `wovenCloth`, `brushedIron`, `polishedBrass`, `glossyGlass`, `glossyProduce`, `smoothPorcelain`, `oakLeaf`, `pineNeedle`, smoke sprites).
- **`lib/expressions.js`** — 8 deterministic facial presets (`neutral`, `happy`, `talk`, `wink`, `joyClosed`, `surprised`, `skeptical`, `determined`), `blendExpression(from, to, alpha)`, `evaluateExpressionTimeline(keyframes, t)`, clamped eye gaze (`lookX`, `lookY`), periodic auto-blink (`~0.14s` every `~3.1s`), deterministic talk visemes, dynamic blush, mustache bounce, and head squash/stretch.
- **`lib/environments.js`** — `createStorybookEnvironment(THREE, { preset })` returning `{ preset, group, lighting, matLib, update(t), applyToScene(scene, heroRig), builders }` with 3 full PBR 3D worlds (`makulay-day`, `malambot-night`, `sunset-fiesta`).
- **`lib/camera.js`** — Continuous drone camera choreography engine (`createCameraTrack`, `actor`, `anchor`, `applyCamera`, `coverageAt`, `auditCameraTrack`) using zero-cut setting segments, anti-overshoot centripetal Catmull-Rom splines, clamped FOV/roll, finite-difference velocity/whip-blur, 9:16 coverage math, and raycast obstruction auditing. See [references/CAMERA_CHOREOGRAPHY.md](./references/CAMERA_CHOREOGRAPHY.md).
- **`lib/careers.js`** — `createCareerStickman(THREE, { career, gender, materials, ...opts })` and `CAREER_PRESETS` building 10 uniformed career characters (`chef`, `doctor`, `firefighter`, `engineer`, `police`, `astronaut`, plus female-default `teacher`, `scientist`, `pilot`, `artist`) and `villager`, all accepting `gender: 'male' | 'female'`, `showLashes`, `hairStyle` (`ponytail`, `bob`, `bun`, `pigtails`, `none`), and `lowerStyle` (`pants`, `skirt`).

## Non-Negotiable Rules
1. **Deterministic Time (`t` in seconds):** `draw(t)` / `renderAt(t)` must be pure and seek-safe (zero `dt` accumulation, zero `requestAnimationFrame`, zero `Date.now()`, seeded PRNG only).
2. **Inverted-Hull Ink Outlines:** Every major character mesh carries a `THREE.BackSide` `#12131A` normal-extruded ink outline so 2D cartoon linework stays crisp inside the 3D world.
3. **Zero Eye Glare & Rim Separation:** Use matte/unlit (`MeshBasicMaterial`) eye fills so angled lights never blow out eyeballs. Pair directional rim light with Fresnel edge highlights matched to the active environment mood.
4. **FK Joint Integrity:** Parent limbs hierarchically (`hips -> spine -> chest -> neck -> head`, `shoulder -> elbow -> hand`, `hip -> knee -> foot`). Joints never detach during gestures or walks.
5. **Explicit Grounding:** Stage floor sits at `y = 0`; planted feet stay flush at `y = 0` with soft radial contact shadows anchored beneath the soles.
6. **Lush World Framing:** Never strand the character in an empty void. Always load one of the 3 `lib/environments.js` presets (or an equivalent foreground/midground/horizon stack).
7. **Zero-Cut Continuous Setting:** Within one setting, choreograph a single unbroken drone segment via `lib/camera.js` (`createCameraTrack`); cut between segments only when switching to a totally different setting.

## Using inside `bnb-pro` Remotion episodes
Import directly from the channel's local skill library:

```js
import * as THREE from 'three';
import {
  createStorybookStickman,
  createCareerStickman,
  createStorybookEnvironment,
  evaluateExpressionTimeline,
  createCameraTrack,
  actor,
  anchor,
  applyCamera,
} from '../../../../skills/storybook-toon-stickman/lib/index.js';
```

Pair with [bnb-pro-animation](../bnb-pro-animation/SKILL.md) for Remotion composition registration, captions, audio mixing, and preview/export rules.
