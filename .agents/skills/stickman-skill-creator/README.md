# Stickman Skill Creator

Local workshop to create, reverse-engineer from reference videos, modify, visually test, and benchmark engine-agnostic **Three.js 3D stickman skills**.

## Quickstart

### 1. Smoke-test the 3D Playwright preview harness
```powershell
python stickman-skill-creator/scripts/render_preview.py `
  --scene stickman-skill-creator/sandbox/sample-stickman.js `
  --out stickman-skill-creator/artifacts/sample-preview
```

### 2. Extract frames & contact sheet from a reference video
```powershell
python stickman-skill-creator/scripts/extract_reference.py "path/to/reference.mp4" --slug my-style
```

### 3. Validate a skill folder
```powershell
python stickman-skill-creator/scripts/validate_skill.py stickman-skill-creator/skills/my-style
```

### 4. Run evals & record benchmark metrics
```powershell
python stickman-skill-creator/scripts/run_evals.py stickman-skill-creator/skills/my-style
```

See [SKILL.md](./SKILL.md) for the full agent workflow, [VIDEO_TO_SKILL_WORKFLOW.md](./references/VIDEO_TO_SKILL_WORKFLOW.md) for matching a reference video, and [ADAPTERS.md](./references/ADAPTERS.md) for HyperFrames and Remotion integration.
