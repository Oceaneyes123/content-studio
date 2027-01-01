---
name: urban-clay-diorama
description: Create and animate vertical 9:16 3D Filipino explainer and diorama scenes in the urban-clay-diorama visual style (soft-matte vinyl/clay PBR, zero black ink outlines) using Three.js.
---

# Urban Clay Diorama 3D Skill

## Standalone workflow

Treat the reference images, library, adapters and evaluation files as optional. Reconstruct the figure from the proportions below using rounded meshes with broad bevels, soft matte diffuse surfaces, a sculpted wedge nose, glossy oval eyes and separate four-finger hands. Parent controls at real pivots. Pose eyes and brows before the action, lock feet under load and align palms to the object. Frame a foreground edge, a readable action plane and a lived-in background. Check the silhouette, catchlights, grip clearance and contact shadow at phone scale. Evaluate each pose from absolute seconds and compare repeated seeks.

## Visual Identity
- **Optional references:** `stickman-skill-creator/artifacts/references/us1-ref/contact_sheet.png` and `stickman-skill-creator/artifacts/references/us2-ref/contact_sheet.png`
- **Aspect Ratio & FPS:** `9:16` vertical (`720x1280` preview / `1080x1920` production), `30 fps`
- **Surface Language:** Clean Cycles-like soft-matte vinyl/clay PBR shading (`MeshStandardMaterial`, `PCFSoftShadowMap`, ACES Filmic tone mapping, warm hemisphere bounce, soft directional key, gentle rim light). **Zero black ink outlines** (`BackSide` hulls are strictly omitted).
- **Character Archetype:** Chunky stylized Filipino vinyl/clay humans (adult `~1.74` units, child `~1.28` units) with large rounded egg heads (`~1:3.5` adult / `~1:3.0` child), short visible neck with collar rim, soft side ears, sculpted rounded-wedge nose, tall glossy dark oval eyes (`#1B1C22`) with white upper-left catchlights, floating curved brows (`#231A15`), matte espresso clay hair (`#2B1E17`), flared cotton shirts, sculpted palms with 4 rounded fingers + thumb, and grounded footwear (`tsinelas`, sneakers, slip-ons).
- **Full Visual Spec:** See [references/design-spec.md](../../../stickman-skill-creator/skills/urban-clay-diorama/references/design-spec.md) for hex palette, proportions, lighting rigs, hair/cast/prop variants, all 4 environments, and editorial graphic overlays.

## Reusable Modules
- **`lib/materials.js`** — `mulberry32(seed)`, `createProceduralEnvMap(THREE, mood)`, and `createUrbanClayMaterialLibrary(THREE, { mood, seed })` producing seeded PBR canvas textures for teal basketball court (`#3D9478`), herringbone brick pavers, matte asphalt, checkered interior tiles, sage-cream tablecloth, porous golden sponge-city cross-section, pebbled soil strata, ribbon/night-lit window towers, corrugated gable roofs, tropical leaf cards, basketball seams, and soft contact shadows.
- **`lib/expressions.js`** — 8 deterministic facial presets (`neutral`, `happy`, `laugh`, `talk`, `focused`, `surprised`, `sad`, `blink`), `blendExpression(from, to, alpha)`, `evaluateExpressionTimeline(keyframes, t)`, clamped eye gaze, periodic auto-blink, talk visemes, D-shaped laugh mouth with tooth arc and pink tongue, and subtle head squash/stretch.
- **`lib/character.js`** — `createUrbanClayCharacter(THREE, opts)` building FK-rigged adult/child and male/female characters with `hairStyle` (`parted`, `bangs-tuft`, `top-bun`, `short-crop`, `none`), `hat` (`none`, `hardhat-white`, `hardhat-yellow`), `armCast` (blue forearm cast + navy sling with silver buckle), `footwear` (`tsinelas`, `sneakers`, `slipons`), and props (`basketball`, `clipboard`, `rake`, `spoon`).
- **`lib/graphics.js`** — Reusable 3D explainer elements: `createHoloRing` (glowing cyan ground ring), `createHudCard` (dark-navy `#172536` rounded-pill status card with `#F2C94C` gold accents/bars), `createMiniJeepney`, `createMiniBus`, and `createMiniCar`.
- **`lib/environments.js`** — `ENVIRONMENT_PRESETS` and `createUrbanClayEnvironment(THREE, { preset, seed })` returning `{ preset, group, lighting, matLib, update(t), applyToScene(scene), meta }` for 4 full 3D worlds:
  - `barangay-court-street`: Teal court, white lines, rust key, backboard/hoop, covered-court columns & signboard, chain-link fence, herringbone sidewalk, storm-drain curb grate, asphalt street w/ leaf piles, utility pole & catenary power lines, branching tropical trees & coconut palm.
  - `diorama-cutaway`: Floating isometric Sponge City cutaway block over `#132844` navy backdrop, porous golden-ochre cross-section, underground cistern with pillars & animated cyan water (`#4BA3E3`), drainage pipe, miniature houses/towers/road/court, and falling rain streaks.
  - `filipino-home-interior`: Warm cream upper walls, sage-teal wainscoting (`#628C7D`), checkered tile floor, dining table w/ sage-cream tablecloth, stew bowls, rice dome, glasses, red/green plastic stools, glowing pendant lamp, grilled window w/ orange-ochre curtains (`#C9782E`), wall clock, family portrait, blue sofa.
  - `creator-desk-night`: Deep petrol-slate studio (`#22343D`), sticky notes, fairy lights, wooden desk (`#B87B3B`), mechanical keyboard (orange `Esc`/`Enter`), mouse, mug, `DISYEMBRE 22` calendar, blue-blade electric fan, parol star window, bokeh motes, and miniature illuminated Manila skyway/jeepney city diorama.

## Non-Negotiable Rules
1. **Engine-Agnostic Contract:** Export `createScene({ THREE, width, height })` returning `{ scene, camera, renderAt, meta }`. See [ADAPTERS.md](../../../stickman-skill-creator/references/ADAPTERS.md).
2. **Zero Black Ink Outlines:** Never attach `BackSide` ink hulls to characters or props. Separate silhouettes with soft-matte PBR shading, directional shadows, warm bounce, and subtle rim light.
3. **Deterministic Time (`t` in seconds):** `renderAt(t, { cameraPreset })` must be pure and seek-safe (zero `dt` accumulation, zero `requestAnimationFrame`, zero `Date.now()`, seeded PRNG only via `mulberry32`).
4. **Glossy Expressive Eyes:** Use dark glossy oval eyes (`#1B1C22`, roughness `0.12`) with crisp unlit white catchlight dots (`#FFFFFF`) so characters feel alive like handcrafted vinyl figures.
5. **FK Joint Integrity:** Parent limbs strictly (`root -> hips -> spine -> chest -> neck -> head`, `shoulder -> elbow -> hand`, `hip -> knee -> foot`). Hands feature sculpted palms, 4 distinct rounded fingers, and opposable thumbs.
6. **Explicit Grounding:** Stage floor sits at `y = 0` (or elevated desk/sidewalk surface when explicitly placed). Planted footwear rests flush with soft contact shadow discs anchored beneath soles.

## Quick Build Procedure
1. When available, consult [references/design-spec.md](../../../stickman-skill-creator/skills/urban-clay-diorama/references/design-spec.md) for palette, proportions, lighting, and set layouts.
2. Build scenes by importing `createUrbanClayCharacter` (`./lib/character.js`), `createUrbanClayEnvironment` (`./lib/environments.js`), `createHudCard` / `createHoloRing` / vehicles (`./lib/graphics.js`), and `evaluateExpressionTimeline` (`./lib/expressions.js`).
3. Animate deterministically via `env.update(t)` and `char.applyExpression(...)` inside `renderAt(t)`.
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
