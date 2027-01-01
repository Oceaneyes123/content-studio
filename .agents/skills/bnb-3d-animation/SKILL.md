---
name: bnb-3d-animation
description: Start, animate, caption, mix, and review Bakit Nga Ba 3D shorts using Three.js and Remotion.
---

## Standalone workflow

Block one Filipino protagonist in a familiar setting. Build the figure in full volume with pelvis, spine, joint pivots, separate gaze, brows and grasp controls. Lead a reach with the eyes, shift weight to the supporting foot, close the grip at contact, then move the object with the hand until release. Check the mechanism from a second angle and verify the reversal still reads muted.

The project starter, named modules, board template and examples below are optional. When absent, create a Remotion composition with Three.js. For each shot record start/end seconds, spoken phrase, action, camera, prop state, contact time, caption and sound. Use reviewed word times from the selected WAV. Compute duration as ceil(audio seconds × fps), evaluate at frame/fps, reconstruct pose and camera from absolute time and release GPU resources on unmount. Use provisional timing only for a labeled animatic.

Build cast records from stable IDs, proportions, colors and accessories. Check front, profile and turn before reusing a design. If captions are requested, group 1–2 words, aim for 18 characters, split at punctuation or gaps over 0.22 s, keep whole words and place heavy outlined white text at 76% height with 9% side margins. Align Foley to visible contact within one frame. Listen for masking and check the loudest moment and tail. Compare sequential playback to random seeks and inspect at phone size. Apply project-specific commands only in a matching checkout.

Use [Bakery](../../../channels/bnb-3d/animation/src/videos/bakery/bakery.js) for a working example of frame-driven animation. Keep the original Bakit Nga Ba project independent.

## Preview before rendering

- Do **not** render the video (MP4 or final export) unless the user explicitly asks to render it.
- Only show the preview using the **Remotion player**.

## Start an episode with the studio project

1. Copy the [scene board](../../../channels/bnb-3d/skills/bnb-3d-animation/assets/BOARD.md) into `productions/bnb-3d/<number-slug>/BOARD.md`. Start with a visible consequence, give the lead one recurring prop, and show the mechanism through an action or comparison. Keep the supplied script and its closing line intact.
2. For a narrated cut, use the [channel voice workflow](../../../channels/bnb-3d/README.md#default-narrator) and the [shared Tagalog stress dictionary](../../../voice/README.md#prepare-pronunciation). Start from the selected narration WAV and reviewed alignment. Use the exact WAV duration and choose shot starts at audible phrase onsets.
3. Create the matching `animation/src/videos/<number-slug>/` folder and add `cast.json` before opening Remotion. Prepare appearances, then build a representative rig and shot. Copy the [Remotion composition starter](../../../channels/bnb-3d/skills/bnb-3d-animation/assets/Episode.jsx) and the [original caption component](../../../channels/bakit-nga-ba/animation/src/engine/compose/Subtitles.tsx) alongside your `film.js`. Export `createFilm(canvas, starts)` from the film and return a rig with `draw(seconds)` and `dispose()`. Use the shot starts to choose the scene and pose deterministically. For asynchronously loaded textures, use the render delay pattern in the [softdrinks episode](../../../channels/bnb-3d/animation/src/videos/05-bakit-maraming-yelo/Episode.jsx).
4. Register the composition at 1080 × 1920 and 30 fps in `animation/src/index.jsx`. Set `component={Episode}` and `calculateMetadata={calculateEpisodeMetadata}`. Pass the measured `starts`, `seconds`, and public audio path in render props. When asked to render a video, default to **2K resolution (1440 × 2560)** by setting `"canvasWidth": 1440` in the render props and passing `--scale=1.3333333333333333` to `npx remotion render` (unless the user specifies another resolution).
5. Board the music and key sounds with the shots. After timed blocking, mark visible contacts in seconds and follow the [score, Foley, and embedding workflow](../../../channels/bnb-3d/skills/bnb-3d-animation/references/AUDIO.md). Only when the user explicitly asks to render a delivered cut that calls for sound, render the voice, score, and Foley together in the final MP4 and verify that mix in playback.
6. When the cut calls for captions, pass reviewed `captionWords` to the starter. Follow the [original-page caption style](../../../channels/bnb-3d/skills/bnb-3d-animation/references/CAPTIONS.md) and reserve space for it in the shot design.

The [softdrinks film](../../../channels/bnb-3d/animation/src/videos/05-bakit-maraming-yelo/film.js) is a reference for cutting between a character using a prop and a 3D mechanism demonstration. Use the [appearance review](#episode-appearance-review) for named characters and the audio reference for the final soundtrack.

## Direct the animation

- Build rounded characters with distinctive hair, expressive brows and visible grips. Stage the action in a recognizable Filipino location with foreground props and background activity.
- Leave cheek blush off by default. Omit it for male characters and enable it only for selected female characters. Vary hair, brows, posture and gestures across the cast.
- Plan what leads the eye, where the camera lands and when the evidence must be readable. Study the sauce pass at 0–8.3 s in reference/ref-2.mp4 and the sign-to-serving pan at 41.4–41.8 s in reference/ref-1.mp4.
- For handoffs, keep one prop and check both grips before, during and after transfer. Review silhouettes, contact, occlusion, caption space and loop continuity at phone size and in motion.

## New episode appearances

Use the same numbered slug in `src/videos/<episode>/` and `productions/bnb-3d/<episode>/`. Before building scenes, derive the cast from the story and save `cast.json` beside `Episode.jsx`. Put the protagonist first. Choose suitable style pools for age, personality and activity. Use a stable channel-wide `identity` only for a returning character, starting with their first appearance.

```json
[
  {"id":"bea","identity":"bea-delacruz","styles":[11,12,13,14,15,17],"accessories":["Hair clips","Ribbon","Headband","Scrunchie"]},
  {"id":"vendor","styles":[1,2,3],"accessory":"Chef's hat"},
  {"id":"lolo","styles":[22,23,24],"accessory":null},
  {"id":"friend"}
]
```

- Run `npm run appearances` in `channels/bnb-3d/animation` and review the printed choices. Remotion CLI also prepares appearances at startup. Run the command again when adding a cast to an open Studio session.
- Use [style numbers](../../../channels/bnb-3d/animation/src/characters/hair/catalog.js) and [compatible accessories](../../../channels/bnb-3d/animation/src/characters/hair/accessories.js). Default choices exclude mature cuts and use optional decorative accessories. Supply everyday hats or occupational items when the story calls for them. Set `hair` to force a number, `accessory` to force a compatible item or `null` to keep hair uncovered. Explicit overrides take priority over returning looks and rotation. To change a returning hairstyle, specify the accessory too if needed.
- Load the saved sheet in every new film. Call the helper once per head when constructing the rig. Remove any copied scalp, tuft, tuft animation and hat geometry. Keep facial hair and brows separate.

```js
import sheet from './appearance.json';
import {applyAppearance} from '../../characters/appearance.js';

// Inside the character builder, after creating the head group.
applyAppearance(head, sheet, characterId);
```

The numbered episode folders define history. The selector avoids the preceding five lead styles when alternatives fit, prefers least recently used styles, and skips optional accessories worn in the preceding episode. Explicit looks and restricted pools can cause repeats. Review the cast at phone size and from the side before scene animation.

Keep the renderer's `appearance.json` alongside its cast and the matching production copy. Both lock the input and selected looks. For a deliberate recast, archive both copies outside their original paths, revise the cast and rerun preparation. Later saved episodes stay locked. The four original compositions retain their authored looks and are excluded from rotation history.

### Hair motion

Keep the model returned by `applyAppearance`. Use a pure pose function in seconds that returns local head yaw and pitch in radians, including the resting pose before the shot. Apply the head transform and call the model on every draw. Pass shot-local time for a hard cut, continuous time for uninterrupted motion. Never accumulate rotation between rendered frames.

```js
const hairModel = applyAppearance(head, sheet, characterId);
function drawHead(seconds) {
  const {yaw, pitch} = poseAt(seconds);
  head.rotation.set(pitch, yaw, 0, 'YXZ');
  hairModel.updateMotion(seconds, poseAt);
}
```

Check the fastest turn, nod, shoulder clearance and settling pose. Fitted hats hold the fringe still. To rebuild the interactive comparison, run `node src/characters/hair/build.mjs --motion` from `animation/` and open `out/hair-motion.html`.

## Episode appearance review

Use [Unang Pandesal](../../../channels/bnb-3d/animation/src/videos/00-unang-pandesal-preview/film.js) as the working example for selection, fitted accessories and secondary motion. Its [cast](../../../channels/bnb-3d/animation/src/videos/00-unang-pandesal-preview/cast.json) supplies choices for each role. The [saved sheet](../../../channels/bnb-3d/animation/src/videos/00-unang-pandesal-preview/appearance.json) records the actual selection. Reserve numbered slugs ending in `-preview` for tests. They rotate against earlier numbered previews only. Production episodes use a separate history.

1. Run `npm run appearances` and `npm run test:appearances` in `channels/bnb-3d/animation`. Compare the selected lead with the preceding five production leads. Check that each accessory fits the activity and the selected hair. Record any deliberate override. Repeat preparation and confirm both saved sheets remain identical.
2. Fit the shared hair group to the head before animating. Reference skull radii are 0.555, 0.508 and 0.502 in local Three.js units. For a different rig, scale the parent by the ratio on each axis. Keep the hair and accessory under the same head transform. Use one pose sampler for the head and hair, including during cuts and seeks.
3. Review the actual scene at phone size. Inspect a front view, a profile, the fastest turn, a nod and the settled pose. Check the hairline, eyebrows, ears, shoulders, hat edge and tie. Follow moving tips through the frame edges and keep handoffs visible. Fixed cuts may remain still. Check that attached accessories stay anchored while loose hair follows through.
4. Revisit a moving frame after a seek and compare the pose. Verify the preview dimensions, duration, frame rate and full decode. Share the playable scene, selected looks and any remaining visual concerns for review before continuing.

To reproduce the silent test, run `npx remotion render src/index.jsx UnangPandesalPreview out/UnangPandesal.mp4 --scale=0.6666666666666666 --gl=angle`. This ten-second motion test uses the Bakery set. Narrated episodes still require approved audio and reviewed timing.
