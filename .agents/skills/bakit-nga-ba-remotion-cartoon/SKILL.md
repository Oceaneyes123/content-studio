---
name: bakit-nga-ba-remotion-cartoon
description: Produce vertical Bakit Nga Ba cartoon shorts in Remotion and Three.js. Use for shot plans, sets, character acting, camera, lighting, sound, and render checks for this channel.
---

# Bakit Nga Ba animation

## Standalone workflow

Use the linked guides and engine helpers only when present. For a new explainer, open on a familiar Filipino puzzle, show a failed assumption, isolate one cause in a matched comparison and return to the original prop to prove the answer. Check factual claims against reliable sources. Write conversational Tagalog with short speakable clauses. Put sources and stage directions outside the spoken section.

Without the project rig, mount layered inked facial features, torso and limbs on joint pivots in a painted Three.js environment. Anchor feet, separate near and far limbs and adjust the drawn view on turns. Keep the camera inside the supported viewing angles. Drive each Remotion frame from seconds using the selected WAV and reviewed words. For every shot record phrase, setup, action, result, camera, contact sound and end pose. Inspect transitions, mouth timing, object ownership and caption clearance at phone size. Watch muted for causality and with audio for sync. For an existing edit require the actual source and compare affected shots before and after.

## 1. Choose one task

Read the user request first. Follow one row. Consult relevant optional guides only when available.

| Request | First action | Finish when |
|---|---|---|
| Advice, plan or read-only review | Inspect the requested files. Use [review checks](../../../channels/bakit-nga-ba/skills/bakit-nga-ba-remotion-cartoon/references/QA_GATES.md) as questions. | Report findings. Leave files untouched. |
| Script or voice only | Follow [inputs](../../../channels/bakit-nga-ba/skills/bakit-nga-ba-remotion-cartoon/references/INPUTS.md). | Deliver the requested stage. |
| New short | Check [inputs](../../../channels/bakit-nga-ba/skills/bakit-nga-ba-remotion-cartoon/references/INPUTS.md), then use [new episode](../../../channels/bakit-nga-ba/skills/bakit-nga-ba-remotion-cartoon/references/NEW_EPISODE.md). | Reach the requested preview or final export. |
| Edit, preview or render an existing short | Find its folder. Follow [existing episode](../../../channels/bakit-nga-ba/skills/bakit-nga-ba-remotion-cartoon/references/EXISTING_EPISODE.md). | Check the affected shots and requested output. |
| Engine or drawing change | Read [engine limits](../../../channels/bakit-nga-ba/skills/bakit-nga-ba-remotion-cartoon/references/CAPABILITIES.md). Reproduce the issue before editing. | Test the changed feature and describe visual evidence. |

If the user requests only a plan, stop after the plan. For a full production, continue through the requested stages. If the folder already exists, resume it. If the request names no episode and several match, ask which one. Never pick the renderer's default episode by accident.

## 2. Direct the episode

### Vary the opening across episodes

- Keep the approved words. [Compare three concepts](../../../channels/bakit-nga-ba/skills/bakit-nga-ba-remotion-cartoon/references/PREPRODUCTION_GUIDE.md#choose-the-opening) for this story. Check the chosen opening again in [muted playback](../../../channels/bakit-nga-ba/skills/bakit-nga-ba-remotion-cartoon/references/QA_GATES.md#review-the-opening).
- Treat recurring phrases such as “Akala mo ba” and “Bakit nga ba” as spoken hooks. They do not call for a thought bubble. Open on the episode’s specific puzzle in motion. For fuel prices, three station meters could turn almost together as a driver looks from one to the next.
- Before locking the board, test whether the opening could fit an unrelated topic with a prop swap. If so, restage it around a specific physical consequence, reveal or reaction.
- Use thought bubbles sparingly throughout the episode. Reserve a brief bubble for an imagined event that viewers might otherwise mistake for reality. Avoid returning to the same face-and-bubble setup for each suspicion or question. Let the next action carry the idea forward.

- Apply the same rule to “Paano kung” and other questions. Show a character testing an assumption, cut to the consequence or let the setting reveal the problem. Avoid turning floating question marks or reaction close-ups into a recurring substitute.

### Plan the sequence

### Preserve the channel style as it evolves

Use the current shared engine and design principles as the reference. Never lock style to an episode, video, screenshot or past commit. Boards supply the story, beats and timing. Rough drawings are staging notes. Keep exploring new sets, silhouettes, color, camera paths and performances.

- Build a representative acting shot first. Use StudioSceneComposer, the shared inked character rig, expressions, choreography, painted Three.js props, motivated lighting and camera director. Check it in Studio before extending the sequence.
- Bind hands to moving props and keep feet grounded. When an action is missing, extend the shared capability narrowly or restage the beat. Get explicit direction before replacing the shared cast with SVG, HTML, Canvas or video. Graphics, textures, diagrams and intentional holds remain available.
- Run `npm run episode:style -- <slug>` before sharing any Studio link. Resolve errors and inspect warnings in context using [style review](../../../channels/bakit-nga-ba/skills/bakit-nga-ba-remotion-cartoon/references/QA_GATES.md#style-review). An unusual shot can be successful. Its purpose and visual result matter more than matching a template.

### Stage the action

Before building sets, complete the [sequence board](../../../channels/bakit-nga-ba/skills/bakit-nga-ba-remotion-cartoon/references/PREPRODUCTION_GUIDE.md) and [camera choreography](../../../channels/bakit-nga-ba/skills/bakit-nga-ba-remotion-cartoon/references/CAMERA_CHOREOGRAPHY.md) for every sequence. Keep independent registration in episode.tsx, shot and acting plans in PLAN.ts and physical locations in sets.ts. Keep existing layouts when revising older work.

- Give each location a recognizable silhouette, layout and working props. A recolored room or shirt cannot establish a new place or person on its own.
- Stage cause, action and consequence in the world. Use purposeful gaze, contact and reaction. A gesture or a written action description alone cannot demonstrate a mechanism.
- Author camera arrivals with keys, endpoints or direction. Vary scale and viewpoint as evidence changes. Justify still holds. Never add jitter or drift to pass motion checks.
- Reserve graphics for brief explanations that physical staging cannot show clearly. Avoid a permanent presenter beneath changing cards. Review all overlays in the composite, including components outside StudioSceneComposer.

### Plan sound with the storyboard

Before animation, [board music and effects](../../../channels/bakit-nga-ba/skills/bakit-nga-ba-remotion-cartoon/references/PREPRODUCTION_GUIDE.md#board-the-sound) against the approved voice. Favor warm, playful curiosity. Prioritize narration, important physical sounds, music, then ambience. After blocking, confirm contacts against the picture, [produce the mix](../../../channels/bakit-nga-ba/skills/bakit-nga-ba-remotion-cartoon/references/AUDIO_DIRECTION.md) and [review playback](../../../channels/bakit-nga-ba/skills/bakit-nga-ba-remotion-cartoon/references/QA_GATES.md#listen-against-picture). Revisit cues after timing edits.

### Make the next scene

For animation work, repeat these steps for each sequence.

1. **Board** the spoken cue, one visible action and what the viewer learns. Use the [worked example](../../../channels/bakit-nga-ba/skills/bakit-nga-ba-remotion-cartoon/references/PREPRODUCTION_GUIDE.md).
2. **Stage** the actor, prop and background. Check the [environment](../../../channels/bakit-nga-ba/skills/bakit-nga-ba-remotion-cartoon/references/ENVIRONMENT_AND_LIGHTING.md) from the actual camera.
3. **Animate** the gaze, gesture and result. Use [expressions](../../../channels/bakit-nga-ba/skills/bakit-nga-ba-remotion-cartoon/references/CHARACTER_EXPRESSIONS.md) and [camera moves](../../../channels/bakit-nga-ba/skills/bakit-nga-ba-remotion-cartoon/references/CAMERA_CHOREOGRAPHY.md). Hold the result long enough to read.
4. **Inspect** the opening, contact and end frames. Watch the move muted, then with sound. Fix the first visible problem and check again.

Use [diagrams](../../../channels/bakit-nga-ba/skills/bakit-nga-ba-remotion-cartoon/references/EDUCATIONAL_GRAPHICS.md) only when they clarify the explanation. Use [transitions](../../../channels/bakit-nga-ba/skills/bakit-nga-ba-remotion-cartoon/references/SHOT_TRANSITIONS.md) to connect ideas. A cut is the default.

## 3. Keep these rules

- Use original characters, staging and narration. Keep private study frames, sheets and videos private. Never publish them or name the study channel in narration or descriptions.
- Use verified facts, including jokes. Keep one steady narrator. Preserve the approved WAV. Use [audio direction](../../../channels/bakit-nga-ba/skills/bakit-nga-ba-remotion-cartoon/references/AUDIO_DIRECTION.md) for the mix.
- Use neutral light unless a visible source or time of day motivates warmth. Keep inked faces clear against painted backgrounds.
- Add captions only on request. Use one or two words per cue. Avoid explanatory text on 3D props.
- Author at 1080 × 1920, 30 fps. Deliver 1440 × 2560 unless the user specifies otherwise.
- Preserve unrelated work. Save progress at each completed stage. Commit or push only on request.

## 4. Check and report

Check opening clarity, continuity, contact, sync and the final frame before delivery. Apply the [QA gates](../../../channels/bakit-nga-ba/skills/bakit-nga-ba-remotion-cartoon/references/QA_GATES.md) when available. If blocked, consult [recovery](../../../channels/bakit-nga-ba/skills/bakit-nga-ba-remotion-cartoon/references/RECOVERY.md) where available and continue independent work. Report the episode, changed files or output path, checks actually run, and any missing evidence. Never claim playback, listening or approval without evidence.
