---
name: storybook-toon-stickman
description: >-
  Create and animate vertical 9:16 3D stickman scenes in the storybook-toon-stickman
  visual style (chunky toon-PBR hybrid hero with inverted-hull ink outlines,
  striped boater hat, thin FK noodle limbs, warm Fresnel rim light, 8 deterministic
  facial expressions, and 3 lush storybook village sets) using engine-agnostic
  Three.js compatible with Playwright previews, HyperFrames, and Remotion.
---

# Storybook Toon Stickman 3D Skill

## Standalone workflow

The reference video, design files and helper modules are optional. Build the proportions below from rounded meshes and articulated joints. Anchor the soles at ground level. Use black inverted hulls for contours, matte eyes, a warm key and soft contact shadows. Fly through a continuous foreground, action plane and horizon. Within one setting, interpolate camera position and aim through timed anchors without cuts. Reset the path only at a location change. Check a turnaround, blink, planted step and prop transfer at phone size. Sample camera and actor transforms from absolute seconds in both playback and random seeks.

## Visual Identity
- **Optional reference:** `stickman-skill-creator/artifacts/ref-video.mp4` (`contact_sheet.png`, `frame_001.png`, `frame_004.png`, `frame_005.png`, `frame_008.png`, `frame_010.png`, `frame_014.png`, `frame_016.png`)
- **Aspect Ratio & FPS:** `9:16` vertical (`720x1280` preview / `1080x1920` production), `30 fps`
- **Character Archetype:** Cartoon-PBR hybrid stickman (`~1.85` units tall) pairing a large porcelain-cream egg head, striped boater hat, chunky royal-purple tunic, and crisp `#12131A` inverted-hull ink outlines with ultra-thin dark noodle limbs.
- **Full Visual Spec:** See [references/design-spec.md](./references/design-spec.md) for proportions, hex palette, ink-outline and Fresnel rim shaders, all 8 expression presets, 3 lighting/environment moods (**Makulay**, **Malambot ang Ilaw**, **Sunset Fiesta**), camera grammar, and caption typography.

## Reusable Modules
- **`lib/materials.js`** — `createStorybookMaterialLibrary(THREE, { preset, seed })` and `createProceduralEnvMap(THREE, preset)` generating seeded procedural PBR texture sets (`map`, `bumpMap`, `roughnessMap`) with distinct material contrast: rough matte natural (`roughStone`, `cobblestone`, `roughBark`, `weatheredWood`, `matteStucco`), semi-matte ceramic/painted (`terracottaTile`, `paintedWood`, `leather`, `glazedTerracotta`), matte fabric (`wovenCloth`), true metals (`brushedIron`, `polishedBrass`), glossy/transparent (`glossyGlass`, `glossyProduce`, `smoothPorcelain`), plus leafy/needle textures (`oakLeaf`, `pineNeedle`) and smoke sprites.
- **`lib/expressions.js`** — 8 deterministic facial presets (`neutral`, `happy`, `talk`, `wink`, `joyClosed`, `surprised`, `skeptical`, `determined`), `blendExpression(from, to, alpha)`, `evaluateExpressionTimeline(keyframes, t)`, clamped eye gaze (`lookX`, `lookY`), periodic auto-blink (`~0.14s` every `~3.1s`), deterministic talk visemes, dynamic blush, mustache bounce, and head squash/stretch.
- **`lib/environments.js`** — `createStorybookEnvironment(THREE, { preset })` returning `{ preset, group, lighting, matLib, update(t), applyToScene(scene, heroRig), builders }` with 3 full PBR 3D worlds, hero-grade branching oak & scalloped multi-tier pine trees, dense wind-swaying 3-blade curved grass & lavender, foundation shrubs, chimney smoke, fluttering cloth, warm window flicker, and butterflies/snow/embers:
  - `makulay-day`: Sunlit storybook village, feathered dirt path, timbered cottages with overflowing flowerboxes, latticed stone windmill, alpine peaks, wildflowers & floating pollen.
  - `malambot-night`: Cozy snowy night village, moon & twinkling stars, sculpted snow roofs & icicles, catenary fairy lights, warm window light pools, snowman & falling snow.
  - `sunset-fiesta`: Golden-hour sunset sky, low backlit sun, catenary fiesta banderitas, vintage glowing streetlamps, warm ember motes & intense fiery Fresnel rim.
- **`lib/camera.js`** — Continuous drone camera choreography engine (`createCameraTrack`, `actor`, `anchor`, `applyCamera`, `coverageAt`, `auditCameraTrack`) using zero-cut setting segments, anti-overshoot centripetal Catmull-Rom splines, clamped FOV/roll, finite-difference velocity/whip-blur, 9:16 coverage math, and raycast obstruction auditing. See [references/CAMERA_CHOREOGRAPHY.md](./references/CAMERA_CHOREOGRAPHY.md).
- **`lib/careers.js`** — `createCareerStickman(THREE, { career, gender, materials, ...opts })` and `CAREER_PRESETS` building 10 distinct uniformed career characters (`chef`, `doctor`, `firefighter`, `engineer`, `police`, `astronaut`, plus female-default `teacher`, `scientist`, `pilot`, `artist`) and `villager`, all accepting `gender: 'male' | 'female'`, `showLashes`, `hairStyle` (`ponytail`, `bob`, `bun`, `pigtails`, `none`), and `lowerStyle` (`pants`, `skirt`).

## Non-Negotiable Rules
1. **Engine-Agnostic Contract:** Export `createScene({ THREE, width, height })` returning `{ scene, camera, renderAt, meta }`. See [ADAPTERS.md](../../references/ADAPTERS.md).
2. **Deterministic Time (`t` in seconds):** `renderAt(t, { cameraPreset })` must be pure and seek-safe (zero `dt` accumulation, zero `requestAnimationFrame`, zero `Date.now()`, seeded PRNG only).
3. **Inverted-Hull Ink Outlines:** Every major character mesh carries a `THREE.BackSide` `#12131A` normal-extruded ink outline so 2D cartoon linework stays crisp inside the 3D world.
4. **Zero Eye Glare & Rim Separation:** Use matte/unlit (`MeshBasicMaterial`) eye fills so angled lights never blow out eyeballs. Pair directional rim light with Fresnel edge highlights matched to the active environment mood.
5. **FK Joint Integrity:** Parent limbs hierarchically (`hips -> spine -> chest -> neck -> head`, `shoulder -> elbow -> hand`, `hip -> knee -> foot`). Joints never detach during gestures or walks.
6. **Explicit Grounding:** Stage floor sits at `y = 0`; planted feet stay flush at `y = 0` with soft radial contact shadows anchored beneath the soles.
7. **Lush World Framing:** Never strand the character in an empty void. Always load one of the 3 `lib/environments.js` presets (or an equivalent foreground/midground/horizon stack).
8. **Zero-Cut Continuous Setting:** Within one setting, choreograph a single unbroken drone segment via `lib/camera.js` (`createCameraTrack`); cut between segments only when switching to a totally different setting.

## Quick Build Procedure
1. When available, load proportions, hex palette, expressions, and environment specs from [references/design-spec.md](./references/design-spec.md), and camera rules from [references/CAMERA_CHOREOGRAPHY.md](./references/CAMERA_CHOREOGRAPHY.md).
2. Import `createStorybookStickman` from `stickman-skill-creator/sandbox/storybook-toon-stickman.js`, expressions from `./lib/expressions.js`, sets from `./lib/environments.js`, and camera splines from `./lib/camera.js`.
3. Drive deterministic expressions with `hero.applyExpression(...)` or `evaluateExpressionTimeline(...)`, animate the world via `env.update(t)`, and apply drone trajectories via `applyCamera(camera, track.camAt(t))`.
4. Render turnaround, expression, environment, material/foliage close-up, and continuous drone QA contact sheets:
   ```powershell
   python stickman-skill-creator/scripts/render_preview.py --scene stickman-skill-creator/sandbox/storybook-toon-stickman.js --out stickman-skill-creator/artifacts/storybook-toon-stickman-preview --width 720 --height 1280 --times 0,0.8,1.6,2.4 --presets front,three-quarter,side,shot
   python stickman-skill-creator/scripts/render_preview.py --scene stickman-skill-creator/sandbox/storybook-expression-showcase.js --out stickman-skill-creator/artifacts/storybook-expressions-qa --width 720 --height 1280 --presets "" --times 0,1,2,3,4,5,6,7
   python stickman-skill-creator/scripts/render_preview.py --scene stickman-skill-creator/sandbox/storybook-environment-showcase.js --out stickman-skill-creator/artifacts/storybook-environments-qa --width 720 --height 1280 --presets "" --times 0,1,2,3,4,5
   python stickman-skill-creator/scripts/render_preview.py --scene stickman-skill-creator/sandbox/storybook-materials-showcase.js --out stickman-skill-creator/artifacts/storybook-materials-qa --width 720 --height 1280 --presets "" --times 0,1,2,3,4,5
   python stickman-skill-creator/scripts/render_preview.py --scene stickman-skill-creator/sandbox/storybook-drone-showcase.js --out stickman-skill-creator/artifacts/storybook-drone-qa --width 720 --height 1280 --presets "" --times 0,1.5,3,4.5,6,7.5,9,11.5
   python stickman-skill-creator/scripts/render_preview.py --scene stickman-skill-creator/sandbox/storybook-careers-showcase.js --out stickman-skill-creator/artifacts/storybook-careers-qa --width 720 --height 1280 --presets "" --times 0,1,2,3,4,5,6,7
   python stickman-skill-creator/scripts/render_preview.py --scene stickman-skill-creator/sandbox/storybook-female-cast-showcase.js --out stickman-skill-creator/artifacts/storybook-female-cast-qa --width 720 --height 1280 --presets "" --times 0,1,2,3,4,5
   ```
5. Inspect each `contact_sheet.png` for brow/hat clearance, eye readability, outline continuity, foot grounding at `y = 0`, rim separation, and depth framing.
6. Validate structure and run regression evals defined in [evals/evals.json](./evals/evals.json):
   ```powershell
   python stickman-skill-creator/scripts/validate_skill.py stickman-skill-creator/skills/storybook-toon-stickman
   python stickman-skill-creator/scripts/run_evals.py stickman-skill-creator/skills/storybook-toon-stickman
   ```
7. Mount into HyperFrames or Remotion using [ADAPTERS.md](../../references/ADAPTERS.md).
