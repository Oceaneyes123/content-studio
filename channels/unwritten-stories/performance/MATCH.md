# Librarian comparison

Use the [approved sheet](../visual-identity/v1/char.png) and the editable [costume](design.js) and [face](face-mesh.js). Run from this directory with channel dependencies installed, Python with Pillow, NumPy, OpenCV and Playwright Chromium, and FFmpeg for the reel.

On a fresh setup run `python -B match.py baseline` once **before** editing. This captures the current rig as a new local control. Preserve any existing baseline. The historical control below was the previous v3 mesh. Run `python -B match.py revised` after edits. Compare body.png, faces.png, angles.png, expressions.png and metrics.json in productions/unwritten-stories/performance-tests/design/revised. Run `python -B capture.py movie` followed by `python -B review.py` for movement checks.

## Eye shading, hair volume and hands

Run `python -B match.py anatomy detail` with the detail pass present. Inspect `design/anatomy/anatomy.png` for the art, previous rig, updated rig and 50% overlay. The hand labels follow the character's own right and left. The watch is on her left. Hand crops are enlarged from the full-body views, so use the drawer and button clips for close joint inspection.

| Fixed crop | Previous grayscale error | Updated error |
|---|---:|---:|
| Eyes | 20.15 | 18.26 |
| Hair and face | 18.28 | 17.96 |
| Right hand | 17.93 | 15.34 |
| Left hand and watch | 19.15 | 19.10 |

These mean absolute differences use the displayed crops before overlay. Lower values indicate closer brightness agreement. The watch-side change is negligible. The front lock remains straighter and the fingers curl sooner than in the illustration. Full-body silhouette overlap is 86.6% front, 73.4% three-quarter, 69.0% profile and 81.1% rear. The earlier detail pass scored 86.9%, 74.0%, 68.9% and 81.3% respectively.

## Feature refinement

Run `python -B match.py detail low-poly` with the earlier low-poly renders present. The comparison sheet in `design/detail/features.png` uses fixed crops at the same scale for each model, with a 50% overlay on the approved art. The portrait and full-body render cameras are unchanged. The following mean absolute grayscale differences come from `feature-mae.json`. Lower values indicate closer brightness agreement across the entire crop, including nearby surfaces.

| Crop | Previous | Updated | What to inspect |
|---|---:|---:|---|
| Eyes | 21.11 | 20.34 | Lid opening, larger irises, outer lash angle. The whites remain brighter than the illustration. |
| Nose | 10.29 | 9.82 | Broader wings, faceted tip and separate nostrils. The underside still has a straighter edge. |
| Lips | 20.06 | 15.07 | Raised corners, wider mouth, shaped upper lip and continuous seam. |
| Hair | 18.63 | 18.11 | Longer swept lock and an angular ridge. This crop includes the face. |
| Hands | 13.92 | 14.19 | Tapered fingers, flatter palms and relaxed thumbs. The crop includes clothing and the watch. |

For a separate hand outline check, use rows 729–814 in the board's first three 252-pixel columns starting at x = 118, 380 and 642. Threshold red above 75 and red minus blue above 40 to isolate the warm shapes below the watch. Approximate intersection over union rises from 46.6% to 62.3%. The direction holds at thresholds 25 and 55. This color test is specific to this costume, backdrop and lighting.

Whole-body overlap is 86.9% front, 74.0% three-quarter, 68.9% side and 81.3% back. The three-quarter view loses 0.4 percentage points against the earlier pass. Review the hands in motion as well as at rest.

## Low-poly finish

Run `python -B match.py low-poly polished` to compare with the smooth pass. Both use the same portrait framing. Preserve broad planar changes across the hair, forehead, cheeks, nose, jaw and clothing. The WebGL face material blends 55% triangle normal with 45% animated vertex normal. This limits hard diagonal seams as the jaw opens. Keep the neck free of horizontal bands at the collar.

Silhouette overlap with the approved artwork is 86.0% front, 74.4% three-quarter, 68.7% profile and 80.9% rear. The color threshold responds to shading, so a score change alone does not indicate a change in proportions. Review the face and expression sheets at delivery size.

## Surface and proportion pass

Run `python -B match.py polished revised` with the previous revised renders present. The second argument selects the control folder. The updated portrait camera uses a 0.414-unit square centered at 1.538 to fit the longer head. The earlier portrait used 0.389 at 1.55. Use the unchanged full-body cameras for scale comparisons.

| View | Revised → polished IoU | SSIM | Mean absolute error / 255 |
|---|---:|---:|---:|
| Front | 85.6% → 85.9% | .557 → .577 | 19.91 → 16.90 |
| Three-quarter | 74.2% → 74.9% | .503 → .522 | 26.22 → 24.19 |
| Side | 68.5% → 69.5% | .530 → .550 | 26.02 → 24.08 |
| Back | 81.0% → 81.8% | .629 → .646 | 18.04 → 16.52 |

The front eye line now falls near row 55 and chin near 95. The new shading softens the cheeks, jaw and neck. The sleeve silhouette remains straighter and the nose narrower than the illustration. Check the closed lids, collar edge and angular hair outline in close shots.

## Earlier results

Each pair shows previous → revised. Higher overlap and SSIM are better. Lower luminance error is better.

| View | Silhouette IoU | SSIM | Mean absolute error / 255 |
|---|---:|---:|---:|
| Front | 78.8% → 85.6% | .557 → .557 | 22.46 → 19.91 |
| Three-quarter | 75.4% → 74.2% | .504 → .503 | 26.44 → 26.22 |
| Side | 69.6% → 68.5% | .547 → .530 | 24.22 → 26.02 |
| Back | 78.8% → 81.0% | .636 → .629 | 18.13 → 18.04 |

The 300 × 590 crops start at row zero, centered at x = 282, 608, 913 and 1255. Orthographic height is 1.78 world units. Yaw is 0, .87, 1.57 and 3.14159 radians. Each image uses its own median background from the first six columns. RGB distance above 38 defines foreground. Shadows may enter the mask. Luminance SSIM uses an 11 × 11 Gaussian window. Both luminance measures cover the union of masks. Portraits use a separate fixed square crop and are excluded from scoring.

Approximate front landmarks in pixels from the top, positive offsets downward.

| Landmark | Art | Previous | Revised | Revised minus art |
|---|---:|---:|---:|---:|
| Crown | 8 | 8 | 8 | 0 |
| Eyes | 56 | 52 | 52 | −4 |
| Chin | 95 | 89 | 89 | −6 |
| Cuff midpoint | 235 | 245 | 250 | +15 |
| Cardigan hem | 318 | 307 | 317 | −1 |
| Trouser hem | 516 | 530 | 517 | +1 |
| Sole | 578 | 580 | 580 | +2 |

The narrower hair sweep and shoulders help the front outline. The head remains slightly short. The face still has sharper cheek planes, lighter eye whites and a more angular mouth. Sleeves and hands hang straighter than in the illustration. Compare arm depth and bun projection in profile before further narrowing the frontal silhouette. Lighting and pose differ across the sheet. The scores measure image agreement only. Visual approval remains open.
