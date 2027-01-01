---
name: stickman-skill-creator
description: >-
  Create, modify, reverse-engineer from reference videos, visually preview, and
  benchmark engine-agnostic Three.js 3D stickman skills. Use when building a new
  3D stickman style skill, cloning a reference video's 3D stickman look and
  motion into a reusable skill, editing an existing stickman skill, or running
  visual/eval regression tests on stickman skills.
---

# Stickman Skill Creator

## Standalone workflow

The directory tree, workshop commands and linked templates below describe an optional implementation. Start from supplied material or a written design brief. Measure normalized head, torso, limb and prop ratios, palette, material response, camera height and motion over time. Separate observations from guesses. Describe the style in text so another artist can rebuild it without the example.

Define a neutral rig, joint pivots, expression controls, set layers and a pure pose-at-seconds function. Demonstrate a turnaround, a contact action and a camera move. For each test record input, timestamp, expected silhouette or contact, measured result and evidence. Seek out of order and compare the same pose. If source footage is unavailable, validate against the written brief and leave source fidelity open.

Workshop for authoring, modifying, and testing engine-agnostic **Three.js 3D stickman skills** with fast Playwright visual previews and **HyperFrames** / **Remotion** export adapters.

## Directory Layout

```text
stickman-skill-creator/
├── SKILL.md                          # This workflow guide
├── README.md                         # Quickstart commands
├── references/
│   ├── VIDEO_TO_SKILL_WORKFLOW.md    # Reverse-engineer a reference video into a skill
│   └── ADAPTERS.md                   # Engine-agnostic Three.js -> HyperFrames & Remotion
├── templates/
│   ├── SKILL.template.md             # Starter SKILL.md for a 3D stickman style
│   └── evals.template.json           # Eval & visual QA assertion schema
├── scripts/
│   ├── extract_reference.py          # FFmpeg keyframe + contact-sheet extractor
│   ├── render_preview.py             # Headless Playwright Three.js multi-angle & timeline renderer
│   ├── validate_skill.py             # Structural linter for SKILL.md + evals
│   └── run_evals.py                  # Eval & visual-gate runner with benchmark history
├── sandbox/
│   ├── preview-harness.html          # Deterministic Three.js preview host
│   └── sample-stickman.js            # Reference FK 3D stickman module (createScene + renderAt)
├── skills/                           # Created 3D stickman skills live here (one folder per skill)
└── artifacts/                        # Local reference frames, renders, contact sheets, benchmarks
```

## Core Workflows

### 1. Video-to-Skill (Match a Reference Video)
When available, follow [VIDEO_TO_SKILL_WORKFLOW.md](./references/VIDEO_TO_SKILL_WORKFLOW.md):
1. Extract reference frames, metadata, and a contact sheet:
   ```powershell
   python stickman-skill-creator/scripts/extract_reference.py <video-path> --slug <style-name>
   ```
2. Inspect the contact sheet and keyframes with `read_file` to capture exact visual tokens (proportions, limb/joint geometry, shader/material response, lighting rig, color palette, camera lens/motion, acting poses, props, captions).
3. Create `stickman-skill-creator/skills/<style-name>/` from [SKILL.template.md](./templates/SKILL.template.md), placing detailed measurements and palette tables in `references/design-spec.md`.
4. Implement a testable Three.js module (`sandbox/<style-name>.js`) adhering to the engine-agnostic contract (`createScene`, `renderAt(t)`).
5. Render a multi-angle turnaround + motion contact sheet and compare side-by-side against the extracted video frames:
   ```powershell
   python stickman-skill-creator/scripts/render_preview.py --scene sandbox/<style-name>.js --out artifacts/<style-name>-preview
   ```
6. Iterate on geometry, materials, lighting, and pose arcs until the rendered contact sheet matches the reference video's design and graphics.

### 2. Create or Modify a 3D Stickman Skill
1. Keep `SKILL.md` concise (< 250 lines). Put bulky rig tables, shader snippets, and prop catalogs in `references/`.
2. Enforce the **Engine-Agnostic Three.js Core** rule:
   - All timing is in **seconds** (`t`), deterministic and seek-safe (`renderAt(t)` produces the exact same frame regardless of prior frames).
   - Never hardcode `requestAnimationFrame` delta-time accumulation or `Math.random()` inside animation loops.
   - Use hierarchical Forward Kinematics (FK) joints (`hips -> spine -> chest -> neck -> head`, `shoulder -> elbow -> hand`, `hip -> knee -> foot`) so limbs never detach.
   - Ground contact is explicit (`y = 0` floor plane; planted foot stays locked to `y = 0`).
3. Validate structure:
   ```powershell
   python stickman-skill-creator/scripts/validate_skill.py stickman-skill-creator/skills/<style-name>
   ```

### 3. Test, Visual QA & Benchmark
1. Define prompt + visual checks in `skills/<style-name>/evals/evals.json` (see [evals.template.json](./templates/evals.template.json)).
2. Run the eval suite and record a benchmark snapshot:
   ```powershell
   python stickman-skill-creator/scripts/run_evals.py stickman-skill-creator/skills/<style-name>
   ```
3. Before promoting a skill to a production channel, verify its adapter compatibility in [ADAPTERS.md](./references/ADAPTERS.md) (HyperFrames and/or Remotion) and link it into `.agents/skills/` if it should be globally discoverable in this workspace.
