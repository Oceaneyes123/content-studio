---
name: pawverse-3d-animation
description: Start, animate, caption, mix, and review Pawverse 3D dog and cat shorts using Three.js and Remotion.
---

## Standalone workflow

Keep the pet's size, markings and ear shape stable. Build articulated shoulder and hip pairs, paws, muzzle, ears and tail. Stage intention through gaze and ear angle before shifting weight. During a walk, plant each loaded paw in world space and release it before its swing. Carry objects with believable muzzle or paw contact. Check the clue, reaction and payoff without narration.

The project starter, named modules, board template and examples below are optional. When absent, create a Remotion composition with Three.js. For each shot record start/end seconds, spoken phrase, action, camera, prop state, contact time, caption and sound. Use reviewed word times from the selected WAV. Compute duration as ceil(audio seconds × fps), evaluate at frame/fps, reconstruct pose and camera from absolute time and release GPU resources on unmount. Use provisional timing only for a labeled animatic.

Build cast records from stable IDs, proportions, colors and accessories. Check front, profile and turn before reusing a design. If captions are requested, group 1–2 words, aim for 18 characters, split at punctuation or gaps over 0.22 s, keep whole words and place heavy outlined white text at 76% height with 9% side margins. Align Foley to visible contact within one frame. Listen for masking and check the loudest moment and tail. Compare sequential playback to random seeks and inspect at phone size. Apply project-specific commands only in a matching checkout.

Use [PorchRainPreview](../../../channels/pawverse-3d/animation/src/videos/00-porch-rain-preview/film.js) for a working example of frame-driven pet animation. Keep the original Pawverse Google Flow workflow independent.

## Preview before rendering

- Do **not** render the video (MP4 or final export) unless the user explicitly asks to render it.
- Only show the preview using the **Remotion player**.

## Start an episode with the studio project

1. Copy the [scene board](../../../channels/pawverse-3d/skills/pawverse-3d-animation/assets/BOARD.md) into `productions/pawverse-3d/<number-slug>/BOARD.md`. Start with a visible behavior or prop, give the lead pet one recurring object, and let the reveal land through physical action. Keep the supplied script and its closing line intact.
2. For a narrated cut, use the [channel voice workflow](../../../channels/pawverse-3d/README.md#default-narrator) with Jesse (`voice/voice-profiles/bakit-nga-ba/jesse.json`) and English alignment (`--language en`). Start from the selected narration WAV and reviewed alignment. Use the exact WAV duration and choose shot starts at audible phrase onsets.
3. Create the matching `animation/src/videos/<number-slug>/` folder and add `cast.json` before opening Remotion. Prepare appearances, then build a representative rig and shot. Copy the [Remotion composition starter](../../../channels/pawverse-3d/skills/pawverse-3d-animation/assets/Episode.jsx) and the [shared caption component](../../../channels/bakit-nga-ba/animation/src/engine/compose/Subtitles.tsx) alongside your `film.js`. Export `createFilm(canvas, starts)` from the film and return a rig with `draw(seconds)` and `dispose()`. Use the shot starts to choose the scene and pose deterministically.
4. Register the composition at 1080 × 1920 and 30 fps in `animation/src/index.jsx`. Set `component={Episode}` and `calculateMetadata={calculateEpisodeMetadata}`. Pass the measured `starts`, `seconds`, and public audio path in render props. When asked to render a video, default to **2K resolution (1440 × 2560)** by setting `"canvasWidth": 1440` in the render props and passing `--scale=1.3333333333333333` to `npx remotion render` (unless the user specifies another resolution).
5. Board the music and key sounds with the shots. After timed blocking, mark visible contacts in seconds and follow the [score, Foley, and embedding workflow](../../../channels/pawverse-3d/skills/pawverse-3d-animation/references/AUDIO.md). Only when the user explicitly asks to render a delivered cut that calls for sound, render the voice, score, and Foley together in the final MP4 and verify that mix in playback.
6. When the cut calls for captions, pass reviewed `captionWords` to the starter. Follow the [caption style](../../../channels/pawverse-3d/skills/pawverse-3d-animation/references/CAPTIONS.md) and reserve space for it in the shot design.

## Direct the animation

- Give dogs and cats distinct silhouettes, proportions, ear language, and tail rhythms. Dogs wag faster and lead with chest/head leans; cats hold still longer, flick tails slowly, and shift weight deliberately.
- Stage scenes at pet eye-level so viewers experience the world from their height. Keep human figures mostly knees-down or framed around hands and props unless a face is needed for the twist.
- Plan what leads the eye, where the camera lands, and when the planted clue must be readable without giving away the twist early.
- For prop carries and handoffs (bowls, blankets, toys, collars), check contact with muzzle/paws before, during, and after the beat. Review silhouettes, occlusion, and caption safe space at phone size and in motion.

## New episode appearances

Use the same numbered slug in `src/videos/<episode>/` and `productions/pawverse-3d/<episode>/`. Before building scenes, derive the pet cast from the story and save `cast.json` beside `Episode.jsx`. Put the protagonist first. Set `species` to `"dog"` or `"cat"`, and optionally narrow `breeds` or `accessories`. Use a stable channel-wide `identity` only for a returning pet, starting with their first appearance.

```json
[
  {"id": "barnaby", "identity": "barnaby-dog", "species": "dog", "accessories": ["Collar & tag", "Red bandana", "Wool scarf"]},
  {"id": "mochi", "species": "cat", "accessories": ["Bell collar", "Bow tie"]},
  {"id": "stray", "species": "cat", "accessory": null}
]
```

- Run `npm run appearances` in `channels/pawverse-3d/animation` and review the printed choices. Remotion CLI also prepares appearances at startup. Run the command again when adding a cast to an open Studio session.
- Use [breed numbers](../../../channels/pawverse-3d/animation/src/characters/pets/catalog.js) (1–6 dogs, 7–12 cats) and [compatible accessories](../../../channels/pawverse-3d/animation/src/characters/pets/accessories.js). Set `breed` to force a specific breed, `accessory` to force a compatible item or `null` to keep the pet bare. Explicit overrides take priority over returning looks and rotation.
- Load the saved sheet in every new film and call `applyPetAppearance(parent, sheet, petId)` once per pet when constructing the rig.

```js
import sheet from './appearance.json';
import {applyPetAppearance} from '../../characters/appearance.js';

const pet = applyPetAppearance(petPivot, sheet, petId);
```

The numbered episode folders define history. The selector avoids repeating the preceding five lead breeds when alternatives fit, prefers least recently used breeds, and skips optional accessories worn in the preceding episode. Reserve numbered slugs ending in `-preview` for tests; they rotate separately from production episodes.

Keep the renderer's `appearance.json` alongside its cast and the matching production copy. Both lock the input and selected looks. For a deliberate recast, archive both copies outside their original paths, revise `cast.json`, and rerun preparation.

### Ear and tail motion

Keep the model returned by `applyPetAppearance`. Use a pure pose function in seconds returning `{yaw, pitch, wag}`. Apply head rotation and call `pet.updateMotion(seconds, poseAt)` on every draw. Never accumulate rotation between rendered frames.

```js
const head = pet.getObjectByName('Head');
function drawPet(seconds) {
  const {yaw, pitch} = poseAt(seconds);
  head.rotation.set(pitch, yaw, 0, 'YXZ');
  pet.updateMotion(seconds, poseAt);
}
```

Check fast head turns, ear follow-through, tail clearance, and settling poses. Run `npm run appearances` and `npm run test:appearances` in `channels/pawverse-3d/animation` after changing character or cast files.
