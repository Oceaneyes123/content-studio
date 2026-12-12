---
name: bakit-nga-ba-remotion-cartoon
description: Create, revise or review Bakit Nga Ba vertical cartoon shorts using 2D inked characters in painted 3D sets with Remotion and Three.js. Use for episode production, character acting, camera choreography, visual QA and the bridge-style cartoon workflow.
---

# Bakit Nga Ba animation

## 1. Choose one task

Read the user request first. Follow one row. Open only the guide needed for the current step.

| Request | First action | Finish when |
|---|---|---|
| Advice, plan or read-only review | Inspect the requested files. Use [review checks](references/QA_GATES.md) as questions. | Report findings. Leave files untouched. |
| Script or voice only | Follow [inputs](references/INPUTS.md). | Deliver the requested stage. |
| New short | Check [inputs](references/INPUTS.md), then use [new episode](references/NEW_EPISODE.md). | Reach the requested preview or final export. |
| Edit, preview or render an existing short | Find its folder. Follow [existing episode](references/EXISTING_EPISODE.md). | Check the affected shots and requested output. |
| Engine or drawing change | Read [engine limits](references/CAPABILITIES.md). Reproduce the issue before editing. | Test the changed feature and describe visual evidence. |

If the user requests only a plan, stop after the plan. For a full production, continue through the requested stages. If the folder already exists, resume it. If the request names no episode and several match, ask which one. Never pick the renderer's default episode by accident.

## 2. Direct the episode

For new productions, inspect two successful episodes from 43-48, including their PLAN.ts, sets.ts and available footage. Yakult and Mang Inasal at f2fb16f0 show how props, framing and movement carry an explanation. Keep current engine features. Use original staging.

Before building sets, complete the [sequence board](references/PREPRODUCTION_GUIDE.md) and [camera choreography](references/CAMERA_CHOREOGRAPHY.md) for every sequence. Keep independent registration in episode.tsx, shot and acting plans in PLAN.ts and physical locations in sets.ts. Keep existing layouts when revising older work.

- Give each location a recognizable silhouette, layout and working props. A recolored room or shirt cannot establish a new place or person on its own.
- Stage cause, action and consequence in the world. Use purposeful gaze, contact and reaction. A gesture or a written action description alone cannot demonstrate a mechanism.
- Author camera arrivals with keys, endpoints or direction. Vary scale and viewpoint as evidence changes. Justify still holds. Never add jitter or drift to pass motion checks.
- Reserve graphics for brief explanations that physical staging cannot show clearly. Avoid a permanent presenter beneath changing cards. Review all overlays in the composite, including components outside StudioSceneComposer.

### Make the next scene

For animation work, repeat these steps for each sequence.

1. **Board** the spoken cue, one visible action and what the viewer learns. Use the [worked example](references/PREPRODUCTION_GUIDE.md).
2. **Stage** the actor, prop and background. Check the [environment](references/ENVIRONMENT_AND_LIGHTING.md) from the actual camera.
3. **Animate** the gaze, gesture and result. Use [expressions](references/CHARACTER_EXPRESSIONS.md) and [camera moves](references/CAMERA_CHOREOGRAPHY.md). Hold the result long enough to read.
4. **Inspect** the opening, contact and end frames. Watch the move muted, then with sound. Fix the first visible problem and check again.

Use [diagrams](references/EDUCATIONAL_GRAPHICS.md) only when they clarify the explanation. Use [transitions](references/SHOT_TRANSITIONS.md) to connect ideas. A cut is the default.

## 3. Keep these rules

- Use original characters, staging and narration. Keep private study frames, sheets and videos private. Never publish them or name the study channel in narration or descriptions.
- Use verified facts, including jokes. Keep one steady narrator. Preserve the approved WAV. Use [audio direction](references/AUDIO_DIRECTION.md) for the mix.
- Use neutral light unless a visible source or time of day motivates warmth. Keep inked faces clear against painted backgrounds.
- Add captions only on request. Use one or two words per cue. Avoid explanatory text on 3D props.
- Author at 1080 × 1920, 30 fps. Deliver 1440 × 2560 unless the user specifies otherwise.
- Preserve unrelated work. Save progress at each completed stage. Commit or push only on request.

## 4. Check and report

Use [QA gates](references/QA_GATES.md) before delivery. If blocked, follow [recovery](references/RECOVERY.md) and continue independent work. Report the episode, changed files or output path, checks actually run, and any missing evidence. Never claim playback, listening or approval without evidence.
