# Bakit Nga Ba Pro (`bnb-pro`)

Independent Tagalog shorts using the [Storybook Toon Stickman](skills/storybook-toon-stickman/SKILL.md) 3D style (chunky toon-PBR hybrid characters with `#12131A` inverted-hull ink outlines, 8 deterministic facial expressions, 11 career/villager presets, lush 3D storybook village sets, and zero-cut continuous drone camera choreography) rendered in Remotion.

Start with the [3D storytelling skill](../../skills/scriptwriting/storytelling/bnb-3d-scriptwriting/SKILL.md). Follow one character through a relatable problem and let the twist reveal how something works. Use the [animation skill](skills/bnb-pro-animation/SKILL.md) and [storybook-toon-stickman](skills/storybook-toon-stickman/SKILL.md) for staging, characters, sets, and camera.

Run `npm ci` (or `npm install`) on a fresh checkout in `animation/`, then `npm run studio`. Open [StorybookPreview](http://localhost:3095/StorybookPreview) for the silent 3-second vertical slice preview. Run `npm run still -- --frame=45` to inspect framing and shading.

Keep episode scripts, approved voice takes, and reviewed timing under `productions/bnb-pro/<episode>/`. Register compositions in `animation/src/index.jsx` and keep each scene in `animation/src/videos/<episode>/`.

Start new episodes with the [scene board and Remotion starter](skills/bnb-pro-animation/SKILL.md#start-an-episode). Use the [audio workflow](skills/bnb-pro-animation/references/AUDIO.md) to embed the music and Foley mix.

## Default narrator

Use [Jesse](../../voice/voice-profiles/bakit-nga-ba/jesse.json) unless the episode specifies another narrator. Follow the [Colab workflow](../../.agents/skills/google-colab/SKILL.md) with VoxCPM2 reference-text continuation enabled and no instruction override. Use the Episode 53 settings from the studio root:

```text
--profile voice/voice-profiles/bakit-nga-ba/jesse.json --seed 4217 --num-step 24 --guidance-scale 1.75 --wpm 152 --min-seconds 25 --target-seconds 32 --max-seconds 36 --max-chars 560 --gpu T4 --fallback-gpu L4
```

Prepare a take-local TTS input using the [shared Tagalog stress dictionary](../../voice/tagalog-stress.json) and [TTS preparation workflow](../../voice/README.md#prepare-pronunciation). Audition the preview before the full take. Align the selected WAV against the locked script with `--language tl`. Keep the WAV and timing together in the same take folder.
