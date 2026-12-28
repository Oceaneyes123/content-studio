---
name: <skill-name>
description: >-
  Create and animate 3D stickman scenes in the <style-name> visual style using
  engine-agnostic Three.js (compatible with HyperFrames and Remotion). Use when
  producing <style-name> shots, rigs, lighting, or camera choreography.
---

# <Style Title> 3D Stickman Skill

## Visual Identity
- **Reference:** `<link or local artifact path>`
- **Aspect Ratio:** `9:16` (`1080x1920`) or `16:9` (`1920x1080`)
- **Silhouette & Rig:** See [references/design-spec.md](./references/design-spec.md)
- **Palette & Lighting:** See [references/design-spec.md](./references/design-spec.md)

## Non-Negotiable Rules
1. **Engine-Agnostic Contract:** Export `createScene({ THREE, width, height })` returning `{ scene, camera, renderAt, meta }`.
2. **Deterministic Time (`t` in seconds):** `renderAt(t)` must be pure and seek-safe (no `dt` drift, no unseeded `Math.random()`).
3. **FK Joint Integrity:** Parent limbs hierarchically (`hips -> spine -> chest -> neck -> head`, `shoulder -> elbow -> hand`, `hip -> knee -> foot`). Never float detached cylinders.
4. **Grounding:** Floor sits at `y = 0`; planted feet touch `y = 0` without sinking or hovering.
5. **Visual Match:** Every new shot must be previewed with `render_preview.py` and checked against the reference contact sheet.

## Build Procedure
1. Load design tokens from [references/design-spec.md](./references/design-spec.md).
2. Build the character rig, props, lighting, and camera choreography in a Three.js scene module.
3. Run Playwright visual preview:
   ```powershell
   python stickman-skill-creator/scripts/render_preview.py --scene <scene.js> --out <out-dir>
   ```
4. Inspect `contact_sheet.png` for silhouette readability, material shading, floor grounding, and framing.
5. Connect to HyperFrames or Remotion using [ADAPTERS.md](../../references/ADAPTERS.md).
