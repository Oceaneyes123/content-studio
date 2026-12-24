---
name: google-colab
description: Preview, render, and manage Content Studio narration on Google Colab with VoxCPM2. Use for Bakit Nga Ba Jesse-stress delivery, Unwritten Stories suspense narration, and Colab session cleanup.
---

# Google Colab narration

Run from the Content Studio root. Use the [voice workflow guide](../../../voice/README.md#preview-and-render-on-colab) for CLI setup, render commands, and session reuse.

## Instruction-based delivery

When the baseline sounds monotone or a passage needs a specific change in delivery, audition a style-guided take with `--instruct`. Give the model concrete direction on emphasis, pauses, and how the energy changes across the passage. Tailor the direction to the channel and scene. For example:

```powershell
--instruct "Speak conversationally. Vary pitch and pace naturally. Emphasize the key words, pause briefly before the reveal, and let the final phrase settle."
```

An instruction switches off reference-text continuation in this runner. Compare the instructed preview with the channel baseline using the same voice reference, excerpt, seed, and batch settings. Choose by ear for natural variation, voice likeness, and pacing before rendering the full take.

## Bakit Nga Ba · Video 42 Jesse-stress

For Tagalog narration, use the [shared stress dictionary and preparation command](../../../voice/README.md#prepare-pronunciation) to create the take-local TTS input.

- Default to lively, conversational delivery with audible syllable stress, natural pauses, and changes in emphasis. Listen for a curious question, a grounded explanation, and a clear change in energy at the reveal. Redo a preview if it sounds flat or the stress sounds forced.
- Use Video 42's [Jesse-stress take](../../../productions/bakit-nga-ba/42-butas-ng-donut-at-skyflakes/jesse-stress/narration.wav) as the delivery reference. For a Jesse take, use the [Jesse profile](../../../voice/voice-profiles/bakit-nga-ba/jesse.json) with its matching reference transcript and leave `--instruct` unset. Check that the dry run reports `continuation=on`. When the episode specifies another voice, keep that voice and use Jesse-stress as a delivery benchmark.
- Make a take-local `tts-input.txt` from the approved script. Add selective tuldik to guide pronunciation, such as `bútas`, `butás`, `hiláw`, and `mantikà`. Avoid adding middle-syllable acute marks to common *malumay* words that VoxCPM2 already reads naturally (e.g., `kalaban`, `nagutom`): extra internal accents can disrupt tokenization and push stress onto the final syllable (`ka-la-BÁN`, `na-gu-TÓM`). Reserve tuldik mainly for final-syllable *mabilis*/*maragsa* cues, glottal stops, or ambiguous pairs (`kíta` vs `kitá`), and remove the mark first if a marked word shifts stress. Keep the approved script and subtitle spelling intact. Use the [Episode 42 TTS input](../../../productions/bakit-nga-ba/42-butas-ng-donut-at-skyflakes/jesse-stress/tts-input.txt) as an example.
- For the Video 42 starting settings, use VoxCPM2 with `--seed 4217 --num-step 24 --guidance-scale 1.75 --wpm 152 --min-seconds 25 --target-seconds 32 --max-seconds 36 --max-chars 560`. The WPM value plans batch boundaries. Judge actual pace from the audio.

## Unwritten Stories · Untold Stories Video 4

- Use the original [Sorry, Kevin narration master](../../../../untold-stories/video/4-sorry-kevin/narration.wav) as the delivery reference. Aim for a measured, conversational English read. Give tense details room to land, keep pauses where they build suspense, and let the delivery tighten as the stakes rise. Preview a passage that moves from setup into tension and compare it with the original by ear.
- For the Video 4 narrator, use `--ref-audio voice/voice-profiles/unwritten-stories/narrator_clean.wav --no-ref-text --num-step 24 --guidance-scale 1.75 --wpm 165` as a starting point. The [original narrator segment manifest](../../../../untold-stories/video/4-sorry-kevin/multivoice_segments/narrator/seg_104/narration_batches/manifest.json) records VoxCPM2, `narrator_clean`, 24 steps, and guidance 1.75. The 165 WPM setting plans batches. Cut at phrase or beat boundaries when the story calls for a shorter take.
- Honor the episode's chosen voice. When the script calls for separate characters, preview those lines with their assigned voices and review how they flow into and out of the narration.

## Preview, render, and hand off

1. Use an explicit voice reference authorized for Colab and a fresh output folder for each take. Run the shared runner with `--dry-run`, then `--preview`. Listen to the preview WAV for voice likeness, natural emphasis, pronunciation, and pace. If the delivery misses the channel benchmark, adjust the pronunciation or audition a reference passage from the same authorized speaker with the intended delivery.
2. Render the full take after the preview passes review. Listen through the stitched WAV and check joins, missing or repeated words, phrasing, and the ending.
3. Verify shutdown with `--status`. If the take's session remains active and is no longer needed, use `--stop-session <session>` and check status again.
4. Record the take and settings. Generate timing from the exact selected narration WAV against the approved script and review flagged words and timestamps before handing it to animation.
