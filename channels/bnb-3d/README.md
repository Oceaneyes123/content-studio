# Bakit Nga Ba 3D

Independent Tagalog shorts with fully modeled Three.js characters and sets. Start with the [3D storytelling skill](../../skills/scriptwriting/storytelling/bnb-3d-scriptwriting/SKILL.md). Follow one character through a relatable problem and let the twist reveal how something works. Use the [animation skill](skills/bnb-3d-animation/SKILL.md) for staging.

Run `npm ci` on a fresh checkout in `animation/`, then `npm run studio`. Open [Bakery](http://localhost:3093/Bakery) for the silent 10-second handoff test. Run `npm run still -- --frame=150` to inspect contact.

Keep episode scripts, approved voice takes and reviewed timing under `productions/bnb-3d/<episode>/`. Register compositions in `animation/src/index.jsx` and keep each scene in `animation/src/videos/<episode>/`.

Start new episodes with the [scene board and Remotion starter](skills/bnb-3d-animation/SKILL.md#start-an-episode). Use the [audio workflow](skills/bnb-3d-animation/references/AUDIO.md) to embed the music and Foley mix.

## Default narrator

Use [Jesse](../../voice/voice-profiles/bakit-nga-ba/jesse.json) unless the episode specifies another narrator. Follow the [Colab workflow](../../.agents/skills/google-colab/SKILL.md) with VoxCPM2 reference-text continuation enabled and no instruction override. Use the Episode 53 settings from the studio root.

```text
--profile voice/voice-profiles/bakit-nga-ba/jesse.json --seed 4217 --num-step 24 --guidance-scale 1.75 --wpm 152 --min-seconds 25 --target-seconds 32 --max-seconds 36 --max-chars 560 --gpu T4 --fallback-gpu L4
```

Prepare a take-local TTS input using the [shared Tagalog stress dictionary](../../voice/tagalog-stress.json) and [TTS preparation workflow](../../voice/README.md#prepare-pronunciation). Audition the preview before the full take. Align the selected WAV against the locked script with `--language tl`. Keep the WAV and timing together in the same take folder.

## Character appearances

For new episodes, follow the [cast workflow](skills/bnb-3d-animation/SKILL.md#new-episode-appearances). In `animation/`, run `npm run appearances` to prepare saved looks and `npm run test:appearances` to test rotation and persistence. Remotion runs the same preparation on startup. Each scene uses `applyAppearance` on the character head.
