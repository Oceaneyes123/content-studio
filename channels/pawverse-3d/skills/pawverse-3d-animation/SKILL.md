---
name: pawverse-3d-animation
description: Start Pawverse 3D episodes, animate dogs, cats and camera in Three.js and Remotion, and render captioned cuts with synchronized music and Foley.
---

Use [PorchRainPreview](../../animation/src/videos/00-porch-rain-preview/film.js) for a working example of frame-driven pet animation. Keep the original Pawverse Google Flow workflow independent.

## Preview before rendering

- Do **not** render the video (MP4 or final export) unless the user explicitly asks to render it.
- Only show the preview using the **Remotion player**.

## Start an episode

1. Copy the [scene board](assets/BOARD.md) into `productions/pawverse-3d/<number-slug>/BOARD.md`. Start with a visible behavior or prop, give the lead pet one recurring object, and let the reveal land through physical action. Keep the supplied script and its closing line intact.
2. For a narrated cut, use the [channel voice workflow](../../README.md#default-narrator) with Jesse (`voice/voice-profiles/bakit-nga-ba/jesse.json`) and English alignment (`--language en`). Start from the selected narration WAV and reviewed alignment. Use the exact WAV duration and choose shot starts at audible phrase onsets.
3. Create the matching `animation/src/videos/<number-slug>/` folder and add `cast.json` before opening Remotion. Prepare appearances, then build a representative rig and shot. Copy the [Remotion composition starter](assets/Episode.jsx) and the [shared caption component](../../../bakit-nga-ba/animation/src/engine/compose/Subtitles.tsx) alongside your `film.js`. Export `createFilm(canvas, starts)` from the film and return a rig with `draw(seconds)` and `dispose()`. Use the shot starts to choose the scene and pose deterministically.
4. Register the composition at 1080 × 1920 and 30 fps in `animation/src/index.jsx`. Set `component={Episode}` and `calculateMetadata={calculateEpisodeMetadata}`. Pass the measured `starts`, `seconds`, and public audio path in render props. When asked to render a video, default to **2K resolution (1440 × 2560)** by setting `"canvasWidth": 1440` in the render props and passing `--scale=1.3333333333333333` to `npx remotion render` (unless the user specifies another resolution).
5. Board the music and key sounds with the shots. After timed blocking, mark visible contacts in seconds and follow the [score, Foley, and embedding workflow](references/AUDIO.md). Only when the user explicitly asks to render a delivered cut that calls for sound, render the voice, score, and Foley together in the final MP4 and verify that mix in playback.
6. When the cut calls for captions, pass reviewed `captionWords` to the starter. Follow the [caption style](references/CAPTIONS.md) and reserve space for it in the shot design.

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
- Use [breed numbers](../../animation/src/characters/pets/catalog.js) (1–6 dogs, 7–12 cats) and [compatible accessories](../../animation/src/characters/pets/accessories.js). Set `breed` to force a specific breed, `accessory` to force a compatible item or `null` to keep the pet bare. Explicit overrides take priority over returning looks and rotation.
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
