---
name: bnb-pro-animation
description: Start Bakit Nga Ba Pro (bnb-pro) episodes using the storybook-toon-stickman 3D style, animate characters and continuous drone cameras, and render captioned cuts with synchronized music and Foley in Remotion.
---

Use [StorybookPreview](../../animation/src/videos/00-storybook-preview/film.js) for a working example of mounting the [storybook-toon-stickman](../storybook-toon-stickman/SKILL.md) 3D style in Remotion. Always read [storybook-toon-stickman](../storybook-toon-stickman/SKILL.md), its [design spec](../storybook-toon-stickman/references/design-spec.md), and [camera choreography](../storybook-toon-stickman/references/CAMERA_CHOREOGRAPHY.md) before authoring scenes.

## Preview before rendering

- Do **not** render the video (MP4 or final export) unless the user explicitly asks to render it.
- Only show the preview using the **Remotion player** (`npm run studio` in `channels/bnb-pro/animation/`).

## Start an episode

1. Copy the [scene board](assets/BOARD.md) into `productions/bnb-pro/<number-slug>/BOARD.md`. Start with a visible consequence, give the lead one recurring prop, and show the mechanism through an action or comparison. Keep the supplied script and its closing line intact.
2. For a narrated cut, use the [channel voice workflow](../../README.md#default-narrator) and the [shared Tagalog stress dictionary](../../../../voice/README.md#prepare-pronunciation). Start from the selected narration WAV and reviewed alignment (`--language tl`). Use the exact WAV duration and choose shot starts at audible phrase onsets.
3. Create the matching `animation/src/videos/<number-slug>/` folder. Copy the [Remotion composition starter](assets/Episode.jsx) alongside your `film.js`. Export `createFilm(canvas, starts)` from `film.js` using `mountStorybookScene` from `../../renderer.js` and the local [storybook-toon-stickman library](../storybook-toon-stickman/lib/index.js). Return a rig with `draw(seconds)` and `dispose()`.
4. Register the composition at `1080 × 1920` and `30 fps` in `animation/src/index.jsx`. Set `component={Episode}` and `calculateMetadata={calculateEpisodeMetadata}`. Pass the measured `starts`, `seconds`, and public audio path in render props. When asked to render a video, default to **2K resolution (`1440 × 2560`)** by setting `"canvasWidth": 1440` in the render props and passing `--scale=1.3333333333333333` to `npx remotion render` (unless the user specifies another resolution).
5. Board the music and key sounds with the shots. After timed blocking, mark visible contacts in seconds and follow the [score, Foley, and embedding workflow](references/AUDIO.md). Only when the user explicitly asks to render a delivered cut that calls for sound, render the voice, score, and Foley together in the final MP4 and verify that mix in playback.
6. When the cut calls for captions, pass reviewed `captionWords` to the starter. Follow the [caption style](references/CAPTIONS.md) and reserve space for it in the shot design.

## Direct the animation (`storybook-toon-stickman`)

- Build characters with `createStorybookStickman` or `createCareerStickman` (`villager`, `chef`, `doctor`, `firefighter`, `engineer`, `police`, `astronaut`, `teacher`, `scientist`, `pilot`, `artist`) from `skills/storybook-toon-stickman/lib/index.js`.
- Keep all `#12131A` inverted-hull ink outlines, matte `MeshBasicMaterial` eye fills, FK joint hierarchy, and grounded soles (`y = 0`) with contact AO.
- Stage inside one of the 3 full PBR worlds (`makulay-day`, `malambot-night`, `sunset-fiesta`) via `createStorybookEnvironment`, or an equivalent foreground/midground/horizon stack. Never strand characters in an empty void.
- Drive expressions deterministically via `hero.applyExpression(...)` or `evaluateExpressionTimeline(keyframes, t)`.
- Choreograph camera movement per setting as a single continuous drone segment using `createCameraTrack`, `actor`, `anchor`, and `applyCamera` from `lib/camera.js`. Cut between segments only when switching to a different setting.
- Keep `draw(seconds)` pure and seek-safe: no `dt` accumulation, no `requestAnimationFrame`, no `Date.now()`, seeded PRNG (`mulberry32`) only.
