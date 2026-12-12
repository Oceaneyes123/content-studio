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

## Directed camera checks

Run `npm run test:camera` without production assets to exercise the Mang Inasal shot plan at 30 fps with an in-memory 82-second fixture. It checks framing landmarks, repeatable reverse seeks, loop endpoints, legacy keys, curved travel and axial focus. For a final review restore the approved narration and timing, run `npm run audit:scene -- MangInasalJollibeeShort` and inspect moving footage. The fixture only validates the camera.

## Character performance review

Pass `{"auditMode":"expressions","actorId":"diner"}` as Remotion still input props to inspect the ten reactions with the actual character design. Omit actorId for the first cast member. This review mode uses a static sheet. Check the timed reactions during ordinary playback as well.

## Independent episode workflow (version 2)

Use a lowercase slug and one of room or shop plus discovery, demonstration, reaction, pursuit or comparison. Example commands from the animation directory follow.

    npm run episode:new -- sample-story room discovery
    npm run episode:check -- sample-story
    npm run episode:review -- sample-story
    npm run episode:render -- sample-story

The generator creates an independent entry with empty PLAN.ts and sets.ts. Implement the approved board before preflight. Review renders a half-scale preview and checks motion against audit/shots.json. Install Python, NumPy and Pillow for preview and export QA. Supply productions/bakit-nga-ba/sample-story/timing.json from the repository root and public/sample-story/narration.wav in animation. The check verifies duration with ffprobe within one frame, creates local timing metadata, typechecks the isolated entry, runs regression checks and renders the turnaround and scene audit. Set REMOTION_BROWSER_EXECUTABLE and REMOTION_GL=swangle for system Chromium on a CPU runner.

After creative review, set approved to true and inputDigest to the printed hash in episode.json. The hash covers episode-local TS, JS and JSON sources except the manifest and generated duration, plus timing and narration. Export requires a matching technical review digest and runs final QA. Recheck changes in imported modules and additional art separately. The render command repeats preflight. Existing compositions can stay on their current entries during migration. Port one episode at a time and compare matched frames before changing its production entry. See benchmarks/README.md.
