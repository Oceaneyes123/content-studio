# Video-to-Skill Workflow

Use this procedure when creating a 3D stickman skill modeled after a specific reference video.

## Step 1: Extract Visual Evidence
Run `extract_reference.py` on the local reference video:
```powershell
python stickman-skill-creator/scripts/extract_reference.py "<video-path>" --slug "<style-slug>" --fps 1 --max-frames 16
```
Outputs in `stickman-skill-creator/artifacts/references/<style-slug>/`:
- `metadata.json` — resolution, aspect ratio, fps, duration, audio info.
- `frames/frame_001.png` ... — sampled keyframes.
- `contact_sheet.png` — 4-column visual overview for rapid inspection.

## Step 2: Visual Deconstruction Checklist
Inspect `contact_sheet.png` and representative keyframes via `read_file`. Record exact observations in `skills/<style-slug>/references/design-spec.md`:

1. **Aspect Ratio & Framing**
   - 9:16 vertical (`1080x1920`) vs 16:9 widescreen (`1920x1080`).
   - Safe zones for captions/HUD and headroom above character.
2. **Stickman Proportions & Silhouette**
   - Total height in world units (default `1.8` units).
   - Head-to-body ratio (e.g., 1:4 stylized vs 1:6 sleek), head shape (sphere, capsule, beveled cube, flat disc), face style (blank, expressive eyes/brows, viseme mouth, glowing visor).
   - Limb thickness, tapering, joint treatment (seamless tube/capsule, visible spheres at elbows/knees, detached floating joints), hands/feet (mittens, capsules, shoes, none).
   - Accessories / role markers (hats, ties, glasses, props, color coding per character).
3. **Materials, Shading & Outlines**
   - Material model: PBR matte clay (`MeshStandardMaterial`, roughness 0.65-0.85), glossy plastic, toon/cel (`MeshToonMaterial` + gradientMap), emissive neon, or inverted-hull black ink outlines.
   - Surface detail: subtle normal/grain, rim glow, ambient occlusion, shadow softness.
4. **Lighting & Environment**
   - Background type: studio cyclorama gradient, dark moody void with floor reflection, minimalist geometric set, or full architectural 3D room.
   - Key / fill / rim light colors, angles, intensity, fog density, and shadow style (crisp directional vs soft contact shadow).
5. **Color Palette Tokens**
   - Exact hex codes for background, floor/set, hero stickman, secondary stickmen, accent/highlight props, and UI/captions.
6. **Camera Language**
   - Focal length / FOV (e.g., 35mm-50mm cinematic vs 28mm dynamic).
   - Motion style: continuous slow push-in, snappy whip-pans, orbit hero shots, low-angle drama, cut cadence.
7. **Animation & Acting Style**
   - Easing feel (snappy overshoot, damped spring, stepped/2s stop-motion feel, smooth Pixar-like arcs).
   - Signature idle, walk, gesture, reaction, and beat-hit timing.
8. **Typography & 2D/3D Overlays**
   - Font weight, stroke/shadow, highlight color, placement, and animation style (word-pop, kinetic card, 3D floating callout).

## Step 3: Build & Visually Diff
1. Author `skills/<style-slug>/SKILL.md` and `skills/<style-slug>/references/design-spec.md`.
2. Build a vertical-slice Three.js test scene in `sandbox/<style-slug>.js` implementing the exact rig, materials, lighting, and a 3-second action beat.
3. Render turnaround + timeline frames with `render_preview.py`:
   ```powershell
   python stickman-skill-creator/scripts/render_preview.py `
     --scene stickman-skill-creator/sandbox/<style-slug>.js `
     --out stickman-skill-creator/artifacts/<style-slug>-preview `
     --width 1080 --height 1920 --times 0,0.75,1.5,2.25
   ```
4. Open both `artifacts/references/<style-slug>/contact_sheet.png` and `artifacts/<style-slug>-preview/contact_sheet.png` with `read_file`.
5. Score alignment on: **Silhouette**, **Material/Shading**, **Lighting/Mood**, **Palette**, **Camera/Framing**, and **Motion**. Fix any gap > 1/5 before locking the skill.
