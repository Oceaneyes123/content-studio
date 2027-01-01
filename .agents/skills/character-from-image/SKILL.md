---
name: character-from-image
description: Reconstruct or refine an editable, rigged Three.js character from reference art. Use for proportion matching, multi-view turnarounds, facial and costume detail, reference overlays and measured render comparisons.
---

# Character From Image

## Standalone workflow

Use the supplied artwork itself as the identity standard. The shared example and librarian project are optional. If the rig is absent, build a neutral joint hierarchy from measured landmarks, separate face controls from head pose and compare transparent overlays at the source camera angle. Label unseen surfaces as inferred. Check a blink, smile, three-quarter turn and weight shift for lost likeness or deformation. Without the actual subject image, prepare the measurement plan and leave likeness unverified.

Adapted from the [shared workflow](https://chatgpt.com/share/6b1f22ab-dac4-83ec-ae18-a3e48cf19cf9). Use original or authorized reference art. Keep the approved reference immutable. Preserve local edits and the existing renderer and rig contracts.

## Gather evidence first

1. Identify which view controls each feature. Record image dimensions, crops, lens clues, pose, light direction, wardrobe side and occluded regions. Mark inferred depth, rear construction and hidden grips. Do not invent confidence in unseen surfaces.
2. Save the old render, including full silhouette and face at rest. For a turnaround match height from crown to contact plane. Use the same world scale for all views. For faces align the eye midpoint and chin using translation, rotation and uniform scale. Keep raw frames too. Never stretch an axis to raise a score.
3. Mark crown, chin, hairline, brow peaks, canthi, iris centers, nose wings, mouth corners, ears and jaw. Record shoulder span, elbows, waist, wrist, fingertip, hip, knee, hem, sole and accessories. Normalize body dimensions to standing height, face dimensions to eye-to-chin distance. Record signed discrepancies and regional difference maps (head/hair, torso, arms/hands, trousers, footwear) before changing geometry.
4. Check standing IK leg/arm reach against default root height before sculpting silhouette depth: even a 1 cm excess in leg length bends the IK knee ~10° forward across side and three-quarter views.
5. Sample colors on lit and shadowed surfaces separately. Decide which differences belong to shape, projection, material or exposure. Preserve the reference style and exaggeration. A stylized face should keep the specific asymmetries of the art.

## Build and refine

- Establish axes, units, pivots and camera before material polish. For model sheets start orthographic. For perspective match horizon and near-to-far scale. Keep a locked comparison camera while iterating.
- Replace disconnected primitive stand-ins (cylinder limbs, spherical joint caps, floating `DoubleSide` 2D garment panels) with continuous custom `BufferGeometry` `SkinnedMesh`es bound to `THREE.Bone`s parented inside the rig's existing hierarchical joint `Group`s. This eliminates joint seams while keeping IK solvers, contact sockets and deterministic backward seeks intact.
- Use shaped superellipse cross-sections (`p`, front/back asymmetry, radial fold modulation) and verify triangle winding automatically whenever loft stations step downward (`-Y`) or along `+X`, and whenever a limb uses negative mirror scale (`scale.x = -1`).
- Add 3-ring deformation weight blends across shoulders, elbows, hips and knees; lock overlapping sleeve/cuff borders to shared bone weights so extreme flexion does not separate layers. Decouple forearm skinning from large wrist-orientation rotations (`~80°`) unless an intermediate pronation bone exists, and bridge palms concentrically from the wrist centerline to the knuckle line while preserving finger socket offsets.
- Build open-front coats/cardigans as solid-thickness C-section shells (outer face, inner lining, beveled placket edges) over contoured inner shirts and continuous branching trousers (pelvis-to-leg crotch manifold). Ground custom-modeled footwear with stacked heels, welts and shadow-catcher contact shadows.
- Shape cheek planes, brow ridge, nose bridge, integrated nostril recesses, 3D ears, lips and jaw around landmarks. Fit eyes behind lids with visible upper lid creases. Verify pupils disappear at full blink and remain within the aperture through gaze extremes. Keep inner mouth cavities scaled inside lip loops during round/alarm poses.
- Build hair from beveled C-curve lock ribbons and multi-lobed twisted chignons over a tucked cranial cap (keep the cap recessed behind front locks to avoid forehead bands).
- For Node-compatible procedural fabrics (knit ribs, twill, linen, leather), generate deterministic `THREE.DataTexture`s in pure JS. Supply raw sRGB bytes (not linear `Color.r/g/b`) when `colorSpace = SRGBColorSpace`, and keep `material.color` white when the pattern texture already carries albedo to avoid double-darkening.
- Separate lighting/tone-mapping tuning from geometry tuning: use `AgXToneMapping` (or neutral tone mapping), `PCFSoftShadowMap`, a soft studio bounce, and a shadow-catcher floor plane matched to the reference key/rim direction.

## Verification loop

Capture front, three-quarter, side and rear plus neutral, doubt, alarm and blink portraits. Compare against the same crop and pose with a 50% overlay and regional silhouette/MAE difference maps. Inspect masks for low-contrast dark garments merging with slate studio backgrounds, and inspect zoomed feature crops (`anatomy.png`, `features.png`) for inverted culling or wrist shelves that global SSIM/IoU miss. Preserve the previous result when testing a change and reject regressions.

Validate full articulation across idle, walking, sitting, overhead arm raising, sharp elbow/knee bending, extreme head rotation, finger articulation (pointing, hooking, opposed grips) and facial expressions, checking both `< 1 mm` geometric contact thresholds and visual deformation for pinching, clipping or separation.

Use silhouette intersection over union, luminance SSIM and mean absolute difference as diagnostics. Describe segmentation, background, alignment and resolution. No single metric certifies identity. A requested 95% is an aspiration unless a metric and acceptance protocol were explicitly agreed.

Return the editable source, comparison sheet, renders, measurements per view, regional fidelity report, motion evidence, remaining differences and approval status. Never equate a passed test suite with visual approval.

## Project recipe

For the librarian, when available, consult the [approved identity](../../../channels/unwritten-stories/visual-identity/v1/README.md) and use the overlay checks above. For other characters define their own view crops and calibration before using this rig's measurements. Keep validation artifacts in the appropriate production folder.
