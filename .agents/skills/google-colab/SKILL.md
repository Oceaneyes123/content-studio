---
name: google-colab
description: Clone and compare new voices, preview and render Content Studio narration with VoxCPM2 on Google Colab, and manage Colab sessions. Use for Bakit Nga Ba and Unwritten Stories delivery.
---

# Google Colab narration

Run from the Content Studio root. Use the [voice workflow guide](../../../voice/README.md#preview-and-render-on-colab) for CLI setup, render commands, and session reuse.

## Calibrate a voice before its first episode preview

Check the voice-specific decisions below and any `<profile>.calibration.md` beside the profile. Reuse the listener's choice for the same recording, transcript, language and model. An episode sample alone does not establish a same-script comparison. For a new or untested voice, or a changed reference, run this comparison first. If samples already exist and the choice is pending, present them again without rerendering. Honor explicit requests for a specific mode or sample scope.

1. Confirm the authorized reference and transcribe exactly what the speaker says, including contractions and code-switching. If a fresh recording is needed, aim for about 20–30 seconds with an observation, a curious question, a brief explanation and a warm ending. Align the reference WAV with the transcript and check flagged words. Keep the original recording.
2. Synthesize **the same spoken transcript** twice in separate take folders. Use the same reference audio, model, text, seed, steps, guidance and batch boundaries. Start with `--seed 4217 --num-step 32 --guidance-scale 1.5` unless the voice has tested settings. Use a plain text input without inline directions or extra pronunciation edits. Dry-run both modes. Verify that the entire passage fits one preview batch, or render all batches of the reference excerpt only.
   - **Continuation** uses the matching reference transcript and no style instruction. Clear any inherited profile instruction for this run. Verify `continuation=on`.
   - **Directed** uses `--instruct` with a short, language-appropriate prompt. Verify `continuation=off`. For gentle Tagalog storytelling, try “Tell this naturally in conversational Filipino, like sharing a family memory with a close friend. Vary the rhythm and emphasis with each thought. Let curiosity lift the question, explain the answer warmly, and soften the last line.”
3. Align each generated WAV against the same text. Compare corresponding sentences for pronunciation, duration, pauses, emphasis, changes in median pitch, and how the question and final line rise or settle. Measure voiced pitch consistently across all three, using the 10th–90th percentile span in semitones. Flag uncertain word boundaries or pitch tracking. Use measurements to locate differences. Choose by listening for likeness, natural variation and the intended emotion.
4. Share the individual WAVs and a volume-matched listening copy in **original → continuation → directed** order, with one-second gaps and start times. Keep the masters at their generated speed. Include a sentence pitch chart when comparing delivery. Release the Colab session before waiting for feedback. If the user is checking samples, stop there.
5. Record the listener's selection beside the profile in `<profile>.calibration.md`, including the reference filename and SHA-256, transcript source, language, model, exact settings, winning prompt if applicable, and comparison paths. Reuse that choice for the next preview on fresh episode text. Verify the delivery transfers before full narration.

### Jim Casual · Bakit Nga Ba

The listener chose **continuation** for [Jim Casual](../../../voice/voice-profiles/bakit-nga-ba/jim-casual.json) in the [same-script comparison](../../../productions/bnb-pro/03-andoks-at-chooks-to-go/pinoy-narrator-5min/jim-casual/reference-comparison/). Use the profile's Tagalog transcript with `jim-casual.mp3` (SHA-256 `6843a7efd0c726f172d89d28a757797e8fa86f3575bb344c89ac183f91dcec4c`) and VoxCPM2. Leave `--instruct` unset and confirm `continuation=on`. Use `--seed 4217 --num-step 32 --guidance-scale 1.5`. The reference audition used `--wpm 144 --min-seconds 28 --target-seconds 43 --max-seconds 50 --max-chars 770`. This preference applies to Jim. Evaluate other voices independently.

#### Approved storytelling approach

Use [Andok’s Act 1 V5](../../../productions/bnb-pro/03-andoks-at-chooks-to-go/pinoy-narrator-5min/jim-casual/storytelling-v5/NOTES.md) as the delivery example. The listener preferred gentle, conversational narration with clear changes of emotion. V5 combines Jim continuation with the listener's supplied performance of “tahimik siyang bumulong” and Tatay’s question. The approval covers that edited performance.

- Split the script at changes of intent, such as recollection, confrontation, explanation and reconciliation. Keep adjacent thoughts together and render each passage in its own folder. Use continuation for the narrator. Preserve the generated pitch and pace. When delivery feels robotic, regenerate the affected passage with better phrase boundaries before trying pitch or speed edits.
- Isolate special delivery such as a whisper or a call for help. A leading `(direction)` in a take-local input applies to that batch and disables continuation for it, even when the overall plan says `continuation=on`. Dry-run each such input as a single batch so the direction covers the complete line. Keep directions out of the subtitle and alignment script.
- For whispers, request soft, airy speech through the last syllable. Check the opening, middle and ending individually for a return to normal voicing, an excessive pause, or a disappearing final word. Listen to the transition with the lead-in and following line. Check the waveform before raising gain. A missing syllable needs a complete take. Use a supplied performance when the listener has approved its use, and record its source and edit boundaries.
- Compare loudness, voicing, high-frequency energy and pauses with a matched performance when available. A quiet voiced line can still sound firm. V5 used a 3 dB lift on the supplied whisper and up to 4 dB on the ending of “bumulong”. Set gains by ear for each new recording and check peak headroom. The listener’s assessment takes priority over matching pitch statistics.
- When a directed whisper stays voiced, audition continuation from a clean, approved whisper by the same speaker with its exact transcript. Compare both takes at matched loudness. In the Andok’s finale the father’s continuation was breathier, while the son’s directed take sustained the whisper better. A reference can lose its effect halfway through a line.
- Check the last 20 ms of every take before joining. A loud tail plus an incomplete last word in transcription warrants a new take. For example, “manalo” ended mid-word around −16 dBFS RMS. A different seed restored the syllable. Save replacement takes separately and record which ones enter the master.
- Align against the assembled WAV. For Tagalog spelling, numbers and brand names, compare free transcription with script-constrained alignment. Inspect waveform boundaries around calls and pauses. Keep uncertain pronunciations listed for listening even when the constrained text matches perfectly.
- When assembling around a locked excerpt, copy its exact PCM samples into a matching-format master, with pauses and fades outside its boundaries. Verify the embedded slice against the approved WAV. Keep an edit list with source files and measured offsets. Generate timing from the assembled master and verify its audio hash. Review flags at joins and quiet lines before animation.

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

1. Check calibration above first. Use the selected voice settings and a fresh output folder for each take. Run the shared runner with `--dry-run`, then `--preview`. Listen to the episode preview WAV for voice likeness, natural emphasis, pronunciation, and pace. If the delivery misses the channel benchmark, adjust the pronunciation or audition a reference passage from the same authorized speaker with the intended delivery.
2. Render the full take after the preview passes review. Listen through the stitched WAV and check joins, missing or repeated words, phrasing, and the ending.
3. Verify shutdown with `--status`. If the take's session remains active and is no longer needed, use `--stop-session <session>` and check status again.
4. Record the take and settings. Generate timing from the exact selected narration WAV against the approved script and review flagged words and timestamps before handing it to animation.
- For statement intonation, measure pitch near punctuation and inspect the actual syllable boundaries. A rising comma may link clauses naturally. Preserve expressive questions and calls. If a word is pronounced correctly but its pitch is wrong, try a small local pitch adjustment and check the transition. For recurring stress errors, use a take-local pronunciation cue or a familiar equivalent and regenerate timing after edits.
