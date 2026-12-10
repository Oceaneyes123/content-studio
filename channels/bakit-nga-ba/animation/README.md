# Bakit Nga Ba animation

`FoodHolesShort` is the active composition. It uses a 1080 × 1920 canvas at 30 fps. The production render script scales that canvas to 1440 × 2560. The 15 previous composition sources are still in `src/videos/`. Their registrations require the episode timing inputs removed from `productions/bakit-nga-ba/`.

## Run from this directory

Use Node.js and npm. Install the exact versions in the lockfile once, then start Remotion Studio.

```powershell
npm ci
npm run studio
```

```powershell
npm run compositions
npm run typecheck
npm run stills -- out/food-holes/frame- 15,1247,1810,1910 0.5 FoodHolesShort
npm run preview -- FoodHolesShort out/food-holes/preview.mp4 0.5
npm run render -- FoodHolesShort out/food-holes/video.mp4
```

The still, preview, audit, and render scripts use Chrome if it is installed at the standard Windows path. Set `REMOTION_BROWSER_EXECUTABLE` to use another Chromium executable. Set `REMOTION_TMP` to place the renderer’s temporary files on a different drive.

## Author an episode

1. Use `productions/bakit-nga-ba/<episode>/` for the script, narration, and reviewed timing. Imported productions preserve the caption data already used by their scene plans.
2. Give Remotion a `PLAN.ts`, `sets.ts`, and composition in `src/videos/<slug>/`. Use [FoodHolesShort](src/videos/food-holes/FoodHolesShort.tsx) and the [episode starter](../skills/bakit-nga-ba-remotion-cartoon/templates/episode-starter/) as examples. Keep scene times in seconds and register the composition in [Root.tsx](src/Root.tsx).
3. Pass the reviewed `timing.json` file’s `words` to `groupWordsToCards`. Set the frame count from `Math.ceil(duration_seconds * fps)` and use that frame count in the plan and composition. Review captions, alignment, and the final spoken clip together.
4. Put the playback WAV in `public/<slug>/` and set `StudioSceneComposer`’s `audioSrc` to its path relative to `public/`. This input is included when Remotion renders the composition.

The [channel skill](../skills/bakit-nga-ba-remotion-cartoon/SKILL.md) covers scene authoring, audio mixing, and frame checks. `npm run typecheck` checks the active engine and registered episodes. The unused `src/shared` showcase experiments retain their original types for reference.
