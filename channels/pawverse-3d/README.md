# Pawverse 3D

Wholesome, emotional English shorts about dogs and cats with fully modeled Three.js characters and sets. Start with the [3D storytelling skill](../../skills/scriptwriting/storytelling/pawverse-3d-scriptwriting/SKILL.md). Follow a dog or cat through a relatable, heartfelt moment and let the twist reframe what was really happening. Use the [animation skill](skills/pawverse-3d-animation/SKILL.md) for staging.

Run `npm ci` (or `npm install`) on a fresh checkout in `animation/`, then `npm run studio`. Open [PorchRainPreview](http://localhost:3094/PorchRainPreview) for the silent 10-second dog-and-cat preview. Run `npm run still -- --frame=150` to inspect framing and poses.

Keep episode scripts, approved voice takes and reviewed timing under `productions/pawverse-3d/<episode>/`. Register compositions in `animation/src/index.jsx` and keep each scene in `animation/src/videos/<episode>/`.

Start new episodes with the [scene board and Remotion starter](skills/pawverse-3d-animation/SKILL.md#start-an-episode). Use the [audio workflow](skills/pawverse-3d-animation/references/AUDIO.md) to embed the music and Foley mix.

## Default narrator

Use [Jesse](../../voice/voice-profiles/bakit-nga-ba/jesse.json) for English narration unless the episode specifies another narrator. Follow the [Colab workflow](../../.agents/skills/google-colab/SKILL.md) with VoxCPM2.

```text
--profile voice/voice-profiles/bakit-nga-ba/jesse.json --seed 4217 --num-step 24 --guidance-scale 1.75 --wpm 152 --min-seconds 25 --target-seconds 35 --max-seconds 55 --max-chars 750 --gpu T4 --fallback-gpu L4
```

Audition the preview before rendering the full take. Align the selected WAV against the locked script with `--language en`. Keep the WAV and timing together in the same take folder.

## Pet appearances

For new episodes, follow the [cast workflow](skills/pawverse-3d-animation/SKILL.md#new-episode-appearances). In `animation/`, run `npm run appearances` to prepare saved breeds and accessories and `npm run test:appearances` to test rotation and persistence. Remotion runs the same preparation on startup. Each scene uses `applyPetAppearance` on the pet rig.
