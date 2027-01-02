---
name: urban-clay-diorama
description: >-
  Create and animate vertical 9:16 explainer and widescreen 16:9 narrative 3D
  scenes in the urban-clay-diorama visual style (soft-matte vinyl/clay PBR,
  zero black ink outlines, sculpted wedge noses, glossy oval eyes with
  catchlights, 4-fingered clay hands, deterministic motion/acting library, and
  14 expression presets) using engine-agnostic Three.js.
---

# Urban Clay Diorama 3D Skill

## Standalone workflow

Reference images and adapters are optional for reconstruction; use the production gate below for playable scenes, even when library or eval files are unavailable. Reconstruct the figure from the proportions below using rounded meshes with broad bevels, soft matte diffuse surfaces, a sculpted wedge nose, glossy oval eyes and separate four-finger hands. Parent controls at real pivots (`hips -> spine -> chest -> neck -> head`, arms on `chest`). Pose eyes and brows before the action, lock feet under load and align palms to the object. Frame a foreground edge, a readable action plane and a lived-in background. Check the silhouette, catchlights, grip clearance, grounding and joint deltas across time. Evaluate each pose from absolute seconds and compare repeated seeks.

## First-pass production gate

For a playable production, apply [first-pass direction and acceptance](../../../stickman-skill-creator/skills/urban-clay-diorama/references/first-pass-direction.md) before handoff. Plan a meaningful visual change every 1–3 seconds in the first 10 seconds, then roughly every 2–4 seconds through the opening minute; don't cut mechanically or break an intentional evidence or emotional hold. Vary camera scale/side and character action based on the story. Build and inspect the opening as a vertical slice, fix defects internally, and carry the same standard through the rest. Prefer the shared motion library and run the reusable [opening review helper](../../../stickman-skill-creator/skills/urban-clay-diorama/lib/opening-review.mjs) or equivalent actual-scene checks; inspect a contact sheet, transient action bursts and uninterrupted phone-size playback. Passing numbers alone is not visual approval. Preserve narration/timing and captions.

## Visual Identity
- **Optional references:** `stickman-skill-creator/artifacts/references/us1-ref/contact_sheet.png` and `stickman-skill-creator/artifacts/references/us2-ref/contact_sheet.png`
- **Aspect Ratio & FPS:**
  - `9:16` vertical explainer (`720x1280` preview / `1080x1920` production), `30 fps`
  - `16:9` widescreen narrative drama (`640x360` test / `1280x720` preview / `1920x1080` production), `30 fps`
- **Surface Language:** Clean Cycles-like soft-matte vinyl/clay PBR shading (`MeshStandardMaterial`, `PCFSoftShadowMap`, ACES Filmic tone mapping, warm hemisphere bounce, soft directional key, gentle rim light). **Zero black ink outlines** (`BackSide` hulls are strictly omitted).
- **Character Archetype:** Chunky stylized vinyl/clay humans with age proportions: `adult` (`~1.74`, `1:3.5`), `elder` (stooped shoulders, silver brows, optional `glasses` & `cardigan`), `child` (`~1.28`, `1:3.0`), `toddler` (`1:2.6`), and `baby` (`1:2.4` with rosy cheeks). Sculpted rounded egg heads, short visible neck with collar rim, soft side ears, rounded-wedge nose, tall glossy dark oval eyes (`#1B1C22`) with white upper-left catchlights, floating curved brows (`#231A15`), optional tear drops, matte clay hair, flared cotton shirts, sculpted palms with 4 rounded fingers + thumb, and grounded footwear (`tsinelas`, sneakers, slip-ons).
- **Full Visual Spec:** See [references/design-spec.md](../../../stickman-skill-creator/skills/urban-clay-diorama/references/design-spec.md) for hex palette, proportions, lighting rigs, hair/cast/prop variants, all 4 explainer environments, `16:9` narrative mood lighting, and editorial graphic overlays.

## Reusable Modules
- **`lib/materials.js`** — `mulberry32(seed)`, `createProceduralEnvMap(THREE, mood)`, and `createUrbanClayMaterialLibrary(THREE, { mood, seed })` producing seeded PBR canvas textures for teal court (`#3D9478`), herringbone brick pavers, matte asphalt, checkered interior tiles, sage-cream tablecloth, porous golden sponge-city cross-section, pebbled soil strata, ribbon/night-lit window towers, corrugated gable roofs, tropical leaf cards, basketball seams, and soft contact shadows.
- **`lib/expressions.js`** — 14 deterministic facial presets: 8 core (`neutral`, `happy`, `laugh`, `talk`, `focused`, `surprised`, `sad`, `blink`) + 6 narrative drama (`worried`, `guilty`, `crying`, `forcedSmile`, `sleep`, `skeptical`). Includes `blendExpression`, `evaluateExpressionTimeline`, `talkCadenceAt` (auto-driven syllable-varied speech cadence when `expr === 'talk'`), clamped eye gaze (supports both `lookX`/`lookY` and `gazeX`/`gazeY` aliases), idempotent `headTilt` composition, tear drop animation, periodic auto-blink (suppressed on `sleep`), and independent channel overrides (`{ brows, eyes, mouth, tears }`).
- **`lib/character.js`** — `createUrbanClayCharacter(THREE, opts)` with true `spine`/`chest` torso twist split, full `setPose()` controls (`hipY`, `hipsRot`, `spineRot`, `chestRot`, `neckRot`, `headRot`, `left/rightShoulder`, `left/rightElbow`, `left/rightWrist`, `left/rightGrip`, `left/rightHip`, `left/rightKnee`, `left/rightAnkle`), `GRIP_PRESETS` (`open`, `relaxed`, `pinch`, `holdCard`, `gripCylinder`, `point`, `fist`), local palm-normal `attachPropToHand(prop, side, opts)`, world-space `lookAtWorld(targetVec3, weight)`, age variants (`adult`, `elder`, `child`, `toddler`, `baby`), `glasses`, `shirtStyle` (`tee`, `polo`, `cardigan`), `hairStyle`, `hat`, `armCast`, `footwear`, and legacy props.
  - *Left/right note:* `joints.leftArm` (`dir=-1`) and `joints.rightArm` (`dir=+1`) keep compatibility with existing sandboxes; `joints.anatomical.{leftArm,rightArm,leftLeg,rightLeg}` and `getArm(side, { anatomical: true })` expose true anatomical sides for new narrative scenes.
- **`lib/motion.js`** — Deterministic, seek-safe (`t`/`p`, zero `dt` state) motion & acting library:
  - Timelines & blending: `blendPose`, `evaluatePoseTimeline`, `applyPoseWithStillness`, `stillnessGate`, `resetCharacter`, `getRestPose`.
  - Distance-coupled locomotion: `evaluateWalk` (stance foot, knee lift, heel-strike/toe-off, pelvic twist, chest counter-twist, smooth stop blend), `evaluateRun` (forward lean, high knee drive, pumping elbows, flight bob), `turnToFace` (staggered eyes -> head -> chest -> hips).
  - Postures: `sitPose(char, seatY, style)` (grounded feet), `crouchPose`, `kneelPose`, `lieSupinePose` (flat on back facing `+Y`), `lieSidePose`.
  - Narrative action clips: `actScreenPress` (IK fingertip-to-screen press with button contact & UI feedback), `actPhoneTap`, `actPhoneCall`, `actWrite`, `actDraw`, `actHandOff` (transfers ownership once at `p = 0.5`), `actHug`, `actReachAndGrip` (with built-in `solveTwoBoneArmIK`).
  - Staging & framing helpers: `frameOTSDevice` (guarantees screen-facing OTS camera hemisphere), `placeOnSurface` (flush tabletop placement with tilt clearance).
  - QA diagnostics: `measureFootGrounding`, `measureHandPropDistance`.
- **`lib/graphics.js`** — Reusable 3D explainer elements: `createHoloRing`, `createHudCard`, `createMiniJeepney`, `createMiniBus`, and `createMiniCar`.
- **`lib/environments.js`** — `ENVIRONMENT_PRESETS` and `createUrbanClayEnvironment(THREE, { preset, seed })` for 4 full 3D worlds: `barangay-court-street`, `diorama-cutaway`, `filipino-home-interior`, and `creator-desk-night`.

## Scene Staging & Anti-Failure Contracts
1. **Never Shoot the Opaque Back of a Hero Screen or Photo:** Any shot whose beat requires reading a phone UI, notice, or photograph MUST place the camera on the screen-facing `+Z` hemisphere (over-the-shoulder or 3/4 insert via `frameOTSDevice`), never front-on showing only the dark casing.
2. **Real IK Fingertip Contact for Screen Presses:** Never animate a floating tapping hand 30–40cm away from a phone. Use `actScreenPress()` to drive the tapping fingertip to the button's 3D world point and drive button-depress / ripple UI feedback from the same `pressAmount`.
3. **No Consecutive Identical Camera Setups:** Never repeat the same medium-front shot across >2 adjacent beats; alternate wide, OTS, insert close-up, and reaction reverse motivated by the narration.
4. **Headroom & Occlusion Clearance:** Preserve ≥8% headroom above the top of hair/bun on medium and close shots, and never block a primary subject's face or hero prop behind another actor's back.
5. **Physical Support & Zero Furniture Clipping:** Babies/children at table height require a visible highchair/stool; tabletop papers and devices must rest flush via `placeOnSurface()` (never slicing through the table slab); standing/kneeling actors must clear chair legs and bicycle wheels.
6. **Bedside & Sleep Realism:** Supine characters in bed default to barefoot (`setFootwearVisible(false)` via `lieSupinePose`) under a quilt/blanket with dim practical-lamp chiaroscuro—never street shoes on top of bright daylight bedding.
7. **Visual Contact-Sheet Inspection:** Always render and visually inspect contact sheets of key beats (not just numeric camera/joint checks) before sign-off.

## Non-Negotiable Rules
1. **Engine-Agnostic Contract:** Export `createScene({ THREE, width, height })` returning `{ scene, camera, renderAt, meta }`. See [ADAPTERS.md](../../../stickman-skill-creator/references/ADAPTERS.md).
2. **Zero Black Ink Outlines:** Never attach `BackSide` ink hulls to characters or props. Separate silhouettes with soft-matte PBR shading, directional shadows, warm bounce, and subtle rim light.
3. **Deterministic Time (`t` in seconds):** `renderAt(t, { cameraPreset })` must be pure and seek-safe (zero `dt` accumulation, zero `requestAnimationFrame`, zero `Date.now()`, seeded PRNG only via `mulberry32`).
4. **Glossy Expressive Eyes:** Use dark glossy oval eyes (`#1B1C22`, roughness `0.12`) with crisp unlit white catchlight dots (`#FFFFFF`) so characters feel alive like handcrafted vinyl figures.
5. **FK Joint Integrity:** Parent limbs strictly (`root -> hips -> spine -> chest -> neck -> head`, `chest -> shoulder -> elbow -> hand`, `hip -> knee -> ankle -> foot`). Hands feature sculpted palms, 4 distinct rounded fingers, and opposable thumbs.
6. **Explicit Grounding & Real Acting:** Stage floor sits at `y = 0`. Planted footwear rests flush with soft contact shadow discs. Characters must animate with real joint deltas, seated/supine/kneeling postures, and local palm-normal prop attachment—never static teleported statues or gliding root translations.

## Quick Build Procedure
1. Consult [references/design-spec.md](../../../stickman-skill-creator/skills/urban-clay-diorama/references/design-spec.md) for palette, proportions, lighting moods (`present-cool`, `memory-warm`, `bedside-night`, `golden-resolve`), and `9:16` / `16:9` staging.
2. Import `createUrbanClayCharacter` (`./lib/character.js`), `lib/motion.js`, `lib/expressions.js`, and either `createUrbanClayEnvironment` (`./lib/environments.js`) for explainers or cutaway 3-wall interior sets for `16:9` narrative dramas.
3. Animate deterministically via `evaluateWalk`, `evaluateRun`, `sitPose`, `lieSupinePose`, `act*`, `lookAtWorld`, and `applyExpression` inside `renderAt(t)`.
4. Render visual QA contact sheets:
   ```powershell
   python stickman-skill-creator/scripts/render_preview.py --scene stickman-skill-creator/sandbox/urban-clay-diorama.js --out stickman-skill-creator/artifacts/urban-clay-diorama-preview --width 720 --height 1280 --presets front,three-quarter,side,shot --times 0,0.8,1.6,2.4
   python stickman-skill-creator/scripts/render_preview.py --scene stickman-skill-creator/sandbox/urban-clay-cast-showcase.js --out stickman-skill-creator/artifacts/urban-clay-cast-qa --width 720 --height 1280 --presets "" --times 0,1,2,3,4,5
   python stickman-skill-creator/scripts/render_preview.py --scene stickman-skill-creator/sandbox/urban-clay-environments-showcase.js --out stickman-skill-creator/artifacts/urban-clay-environments-qa --width 720 --height 1280 --presets "" --times 0,1,2,3,4,5,6,7
   ```
5. Validate structure and run evals defined in [evals/evals.json](../../../stickman-skill-creator/skills/urban-clay-diorama/evals/evals.json):
   ```powershell
   python stickman-skill-creator/scripts/validate_skill.py stickman-skill-creator/skills/urban-clay-diorama
   python stickman-skill-creator/scripts/run_evals.py stickman-skill-creator/skills/urban-clay-diorama
   ```
6. Mount into HyperFrames or Remotion using [ADAPTERS.md](../../../stickman-skill-creator/references/ADAPTERS.md).
