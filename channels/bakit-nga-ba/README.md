# Bakit Nga Ba

Source project is [claude-animated](../../../claude-animated/). Use the shared [Tagalog scripting guide](../../skills/scriptwriting/educational/tagalog-guide.md). Keep source notes and visual directions above `## Salaysay`. Use Reid from the [voice catalog](../../voice/voice-profiles/README.md) and run alignment with `--language tl`.

## Audition a more expressive read

Prepare narration using the [shared Tagalog stress dictionary](../../voice/tagalog-stress.json) and [TTS preparation workflow](../../voice/README.md#prepare-pronunciation).

Untold Stories selected VoxCPM2’s style-guided cloning after comparing it with continuation from a reference transcript. The expressive Reid profile applies the same method to the Tagalog reference. The direction calls for a curious question, a brief pause before the reveal, and clear emphasis on the key word. [Untold Stories A/B results](../../../untold-stories/video/3-the-wallet-on-oak-street/ab_test/audio_AB_test.md), [VoxCPM2 cloning examples](https://github.com/OpenBMB/VoxCPM)

From the studio root, preview the same approved excerpt with both profiles. Pick a short excerpt with a question and a reveal, then use `--dry-run` to check that it fits in one batch. Use the same seed, steps, and guidance in both runs. Each output directory keeps its own `batch_001.wav`.

```powershell
$excerpt = 'productions/bakit-nga-ba/my-episode/audition.txt'
$profiles = 'voice/voice-profiles/bakit-nga-ba'
$out = 'productions/bakit-nga-ba/my-episode/audition'
python -m voice.colab.render_narration_colab $excerpt --profile "$profiles/reid.json" --seed 2430 --num-step 24 --guidance-scale 1.75 --preview --batches-dir "$out/continuation"
python -m voice.colab.render_narration_colab $excerpt --profile "$profiles/reid-expressive.json" --seed 2430 --num-step 24 --guidance-scale 1.75 --preview --batches-dir "$out/expressive"
```

Listen for natural Tagalog stress, intelligibility, and emphasis through the reveal. The expressive profile is an audition candidate. Use the selected profile for the full script, then regenerate timing from the rendered WAV.

## Animation handoff

The [local Remotion project](animation/README.md) contains the Three.js engine, 15 registered compositions, and their playback mixes. Imported scripts and reviewed word timing live under `productions/bakit-nga-ba/`. For new episodes, pass the reviewed words from `timing.json` to the caption grouper and calculate frames as `Math.ceil(duration_seconds * fps)`.

The [Bakit Nga Ba Remotion Cartoon skill](skills/bakit-nga-ba-remotion-cartoon/SKILL.md) includes the channel’s animation, mix, and quality checks, plus the reference library and templates.
