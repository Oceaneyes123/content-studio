---
name: google-colab
description: Design original voices from scripts and instructions alone, clone reference voices, compare takes and render VoxCPM2 narration on Google Colab. Use for Bakit Nga Ba and Unwritten Stories delivery.
---

# Google Colab narration

## Standalone workflow

The studio runner, previous takes, profiles and pitch helper are optional. With just a script and directions, use voice design below. Without the runner, use an authorized Colab GPU session with the VoxCPM2 Python package, PyTorch and SoundFile installed. Supply `spoken` as one clean passage and `direction` as the voice description. For cloning only, supply an authorized audio path and optionally its exact transcript. Preview one passage before continuing.

```python
import soundfile as sf
import torch
from voxcpm import VoxCPM

model = VoxCPM.from_pretrained("openbmb/VoxCPM2", device="cuda",
                               load_denoiser=False, optimize=False)

def preview(spoken, direction, output, reference=None, transcript=None, seed=4217):
    from pathlib import Path
    if not spoken.strip() or not (reference or direction.strip()):
        raise ValueError("Supply speech and a voice description or reference")
    if transcript and (not reference or direction.strip()):
        raise ValueError("Continuation needs reference audio and no direction")
    if Path(output).exists():
        raise FileExistsError(output)
    options = {}
    if reference:
        options["reference_wav_path"] = str(reference)
    if transcript:
        options.update(prompt_wav_path=str(reference), prompt_text=transcript)
    control = direction.strip()
    text = f"({control}){spoken}" if control else spoken
    torch.manual_seed(seed)
    wav = model.generate(text=text, inference_timesteps=32, cfg_value=1.5, **options)
    sf.write(output, wav, model.tts_model.sample_rate, subtype="PCM_24")
```

Use a new WAV path per take. Download and verify each file before releasing the session. For a full read, group linked thoughts, trim only confirmed dead air, join at quiet boundaries and listen across each join. Align the exact result with a language-appropriate word aligner. Without a pitch helper, listen to the first and last stressed syllables in consecutive lines. If measuring, compare medians of the first and last 300 ms of voiced frames, shortening windows to avoid overlap. Flag pronunciation and alignment doubts separately. Without a runtime, deliver the prompt, passage boundaries and listening plan and mark synthesis untested. The remaining studio commands and named recordings are optional examples.

For the optional studio runner, work from the Content Studio root. See the [voice workflow guide](../../../voice/README.md#preview-and-render-on-colab) for CLI setup, render commands, and session reuse.

## Choose the voice source first

Use **voice design** when given only a script and direction or asked for an original narrator. Work directly from the script without consulting recordings, profiles or prior episodes. Skip clone calibration and channel audio examples. If the user wants a specific speaker's identity, use **cloning** with their authorized reference. Never silently substitute a designed voice for a missing named speaker. A request for a similar delivery can use voice design by describing the performance in words.

### Voice design from script and instructions alone

1. Read the spoken text. Identify who is speaking, who is listening, what changes and where the thought lands. Infer a simple delivery from context when the brief is sparse. Keep names of real speakers, production notes and directions out of the spoken copy.
2. Write one short instruction in plain language. Start with stable traits such as language, accent, register, texture and relationship to the listener. Follow with one performance change motivated by the script. For an explainer, move from curiosity to a clear answer. For a personal story, let the speaker hesitate at the turn and settle into the consequence. Avoid asking for a pitch change on every sentence.
3. Pass the instruction without surrounding parentheses. The worker formats it for VoxCPM2 on every batch. Omit all voice, profile and reference options. Use a fresh take directory containing only the spoken script as `tts-input.txt`. Example from the studio root, replacing the example path with the actual take:

```powershell
$take = 'productions/bnb-pro/my-episode/design-a'
$direction = 'Adult Filipino man with a warm mid-low register speaking conversational Tagalog to a friend. Start matter-of-factly, pause at the surprise, then soften the last thought.'
$design = @(
  "$take/tts-input.txt", '--instruct', $direction,
  '--seed', '4217', '--num-step', '32', '--guidance-scale', '1.5',
  '--wpm', '150', '--min-seconds', '15', '--target-seconds', '24', '--max-seconds', '32'
)
python -X utf8 -m voice.colab.render_narration_colab @design --dry-run
python -X utf8 -m voice.colab.render_narration_colab @design --preview
```

4. Verify `Voice=voice-design | ref=none | continuation=off` before previewing. Listen to `narration_batches/batch_001.wav` for a believable speaker, accent, complete words and changes in emphasis. For Tagalog, check stress, code-switches, linked clauses and statement endings. If a direction is spoken aloud, simplify it and retry. Use the same excerpt and seed to compare wording, then vary only the seed to audition another voice.
5. Test the chosen instruction on a different passage. Keep its voice description, model and seed fixed. Compare adjacent batches for speaker drift. A seed cannot guarantee identity across texts. If drift persists, try keeping related lines together and audition again. Stay reference-free unless the user chooses cloning. Record the instruction, seed, settings, listener choice and remaining issues beside the take. Apply the delivery checks below using the script and intended performance as the benchmark.

## Calibrate a reference clone before its first episode preview

Check the voice-specific decisions below and any `<profile>.calibration.md` beside the profile. Reuse the listener's choice for the same recording, transcript, language and model. An episode sample alone does not establish a same-script comparison. For a new or untested voice, or a changed reference, run this comparison first. If samples already exist and the choice is pending, present them again without rerendering. Honor explicit requests for a specific mode or sample scope.

1. Confirm the authorized reference and transcribe exactly what the speaker says, including contractions and code-switching. If a fresh recording is needed, aim for about 20–30 seconds with an observation, a curious question, a brief explanation and a warm ending. Align the reference WAV with the transcript and check flagged words. Keep the original recording.
2. Synthesize **the same spoken transcript** twice in separate take folders. Use the same reference audio, model, text, seed, steps, guidance and batch boundaries. Start with `--seed 4217 --num-step 32 --guidance-scale 1.5` unless the voice has tested settings. Use a plain text input without inline directions or extra pronunciation edits. Dry-run both modes. Verify that the entire passage fits one preview batch, or render all batches of the reference excerpt only.
   - **Continuation** uses the matching reference transcript and no style instruction. Clear any inherited profile instruction for this run. Verify `continuation=on`.
   - **Directed** uses `--instruct` with a short, language-appropriate prompt. Verify `continuation=off`. For gentle Tagalog storytelling, try “Tell this naturally in conversational Filipino, like sharing a family memory with a close friend. Vary the rhythm and emphasis with each thought. Let curiosity lift the question, explain the answer warmly, and soften the last line.”
3. Align each generated WAV against the same text. Compare corresponding sentences for pronunciation, duration, pauses, emphasis, changes in median pitch, and how the question and final line rise or settle. Measure voiced pitch consistently across all three, using the 10th–90th percentile span in semitones. Flag uncertain word boundaries or pitch tracking. Use measurements to locate differences. Choose by listening for likeness, natural variation and the intended emotion.
4. Share the individual WAVs and a volume-matched listening copy in **original → continuation → directed** order, with one-second gaps and start times. Keep the masters at their generated speed. Include a sentence pitch chart when comparing delivery. Release the Colab session before waiting for feedback. If the user is checking samples, stop there.
5. Record the listener's selection beside the profile in `<profile>.calibration.md`, including the reference filename and SHA-256, transcript source, language, model, exact settings, winning prompt if applicable, and comparison paths. Reuse that choice for the next preview on fresh episode text. Verify the delivery transfers before full narration.

## Test delivery on fresh text for every voice

After designing a voice or calibrating a clone, audition a short passage in the target language with several consecutive statements, a change of thought and a consequence. Include a question only if the script calls for one. A same-transcript clone can reproduce the reference melody yet repeat one pattern on new material.

1. **Listen for the pattern.** Play the passage straight through. Mark where each sentence starts, which word carries emphasis, how the last syllable lands and how long the next thought waits. Check for repeated rises, identical drops, rushed reactions and changes in speaker likeness. Compare similar sentences across takes. For clones, also listen to the reference.
2. **Test phrasing first.** Keep connected thoughts in one batch. Split at a genuine change of intent. Check the dry run because the runner restarts a fixed seed at each batch. In a TTS-only copy, try a comma for a small break, a dash to carry one thought into the next or an ellipsis before a reaction. Use punctuation natural to the language. Preserve the spoken words, approved script and subtitle spelling. Listen for unintended questions, altered stress or exaggerated pauses.
3. **Isolate the cause.** Keep a baseline and change one variable per audition when diagnosing a problem. Try boundaries or punctuation, then a different recorded seed for the affected passage. For voice design, adjust the performance instruction while keeping the speaker description stable. For clones, if the reference itself lacks the desired expression, recalibrate with a more expressive authorized recording and its exact transcript. Recheck likeness after each change.
4. **Finish the best performance.** Regenerate missing syllables or consistently flat delivery. If only pacing or emphasis needs work, insert short pauses at quiet gaps and use subtle phrase gain with smooth fades. Preserve breaths, consonants and the raw take. Listen across joins and check peaks. Derive edits from the new performance. Avoid applying the example's timings or a fixed pitch curve to other voices.
5. **Compare at equal loudness.** Play the baseline, raw alternative and paced edit with labeled start times and one-second gaps. Judge likeness, intelligibility, emotional movement and natural rhythm. Save the winning input, settings, edit list and listener choice. Verify on another passage before a full render. Align the exact selected WAV after edits.

For repeated openings or endings, use the [sentence pitch check](../../../voice/README.md#audition-repeated-tagalog-sentence-patterns) on each aligned take with the same script punctuation. Inspect flagged timestamps by ear. Pitch spread can reflect one unusual syllable or an alignment error. Never optimize for a percentage increase.

## Jim Casual · Bakit Nga Ba

The listener chose **continuation** for [Jim Casual](../../../voice/voice-profiles/bakit-nga-ba/jim-casual.json) in the [same-script comparison](../../../productions/bnb-pro/03-andoks-at-chooks-to-go/pinoy-narrator-5min/jim-casual/reference-comparison/). Use the profile's Tagalog transcript with `jim-casual.mp3` (SHA-256 `6843a7efd0c726f172d89d28a757797e8fa86f3575bb344c89ac183f91dcec4c`) and VoxCPM2. Leave `--instruct` unset and confirm `continuation=on`. Use `--seed 4217 --num-step 32 --guidance-scale 1.5`. The reference audition used `--wpm 144 --min-seconds 28 --target-seconds 43 --max-seconds 50 --max-chars 770`. This preference applies to Jim. Evaluate other voices independently.

### Preferred BNB Pro opening

The listener preferred the second read at 27.094 s in the [level-matched comparison](../../../productions/bnb-pro/03-andoks-at-chooks-to-go/pinoy-narrator-5min/jim-casual/dynamics-preview/Jim-original-vs-paced.wav). Use [Jim-paced.wav](../../../productions/bnb-pro/03-andoks-at-chooks-to-go/pinoy-narrator-5min/jim-casual/dynamics-preview/Jim-paced.wav) as a delivery reference for future previews. The existing episode master remains separate.

- Use the Jim Casual continuation settings above. The [71-word TTS copy](../../../productions/bnb-pro/03-andoks-at-chooks-to-go/pinoy-narrator-5min/jim-casual/dynamics-preview/tts-input.txt) kept all eight sentences in one batch. “Highway — nakatayo” carried the scene forward. “Nagtagpo ang mata ninyo… pero umiwas” left room for the reaction. “Kahit mainit sa labas — nanlamig ang dibdib mo” emphasized the contrast.
- The raw take ran 24.47 s. Eight pauses of 80–350 ms, selective phrase reductions of 0.5–2 dB, 5 ms fades and a 250 ms tail brought it to 26.34 s. Pitch and playback speed stayed unchanged. Both comparison excerpts were matched to −22 LUFS integrated. See the [edit list](../../../productions/bnb-pro/03-andoks-at-chooks-to-go/pinoy-narrator-5min/jim-casual/dynamics-preview/NOTES.md).
- The reference, seed, phrasing, batch boundaries and finishing changed together. The preference covers the combined performance. Recheck “Tirik” and the short final “mo” before any production use.

### Approved storytelling approach

Use [Andok’s Act 1 V5](../../../productions/bnb-pro/03-andoks-at-chooks-to-go/pinoy-narrator-5min/jim-casual/storytelling-v5/NOTES.md) as the delivery example. The listener preferred gentle, conversational narration with clear changes of emotion. V5 combines Jim continuation with the listener's supplied performance of “tahimik siyang bumulong” and Tatay’s question. The approval covers that edited performance.

- Split the script at changes of intent, such as recollection, confrontation, explanation and reconciliation. Keep adjacent thoughts together and render each passage in its own folder. Use continuation for the narrator. Preserve the generated pitch and pace. When delivery feels robotic, regenerate the affected passage with better phrase boundaries before trying pitch or speed edits.
- Isolate special delivery such as a whisper or a call for help. A leading `(direction)` in a take-local input applies to that batch and disables continuation for it, even when the overall plan says `continuation=on`. Dry-run each such input as a single batch so the direction covers the complete line. Keep directions out of the subtitle and alignment script.
- For whispers, request soft, airy speech through the last syllable. Check the opening, middle and ending individually for a return to normal voicing, an excessive pause, or a disappearing final word. Listen to the transition with the lead-in and following line. Check the waveform before raising gain. A missing syllable needs a complete take. Use a supplied performance when the listener has approved its use, and record its source and edit boundaries.
- Compare loudness, voicing, high-frequency energy and pauses with a matched performance when available. A quiet voiced line can still sound firm. V5 used a 3 dB lift on the supplied whisper and up to 4 dB on the ending of “bumulong”. Set gains by ear for each new recording and check peak headroom. The listener’s assessment takes priority over matching pitch statistics.
- When a directed whisper stays voiced, audition continuation from a clean, approved whisper by the same speaker with its exact transcript. Compare both takes at matched loudness. In the Andok’s finale the father’s continuation was breathier, while the son’s directed take sustained the whisper better. A reference can lose its effect halfway through a line.
- Check the last 20 ms of every take before joining. A loud tail plus an incomplete last word in transcription warrants a new take. For example, “manalo” ended mid-word around −16 dBFS RMS. A different seed restored the syllable. Save replacement takes separately and record which ones enter the master.
- Align against the assembled WAV. For Tagalog spelling, numbers and brand names, compare free transcription with script-constrained alignment. Inspect waveform boundaries around calls and pauses. Keep uncertain pronunciations listed for listening even when the constrained text matches perfectly.
- When assembling around a locked excerpt, copy its exact PCM samples into a matching-format master, with pauses and fades outside its boundaries. Verify the embedded slice against the approved WAV. Keep an edit list with source files and measured offsets. Generate timing from the assembled master and verify its audio hash. Review flags at joins and quiet lines before animation.

## Instruction-based delivery for reference clones

When the baseline sounds monotone or a passage needs a specific change in delivery, audition a style-guided take with `--instruct`. Give the model concrete direction on emphasis, pauses, and how the energy changes across the passage. Tailor the direction to the channel and scene. For example:

```powershell
--instruct "Speak conversationally. Vary pitch and pace naturally. Emphasize the key words, pause briefly before the reveal, and let the final phrase settle."
```

An instruction switches off reference-text continuation in this runner. Compare the instructed preview with the channel baseline using the same voice reference, excerpt, seed, and batch settings. Choose by ear for natural variation, voice likeness, and pacing before rendering the full take.

## Bakit Nga Ba · Video 42 Jesse-stress

For Tagalog narration, use the [shared stress dictionary and preparation command](../../../voice/README.md#prepare-pronunciation) to create the take-local TTS input.

- Default to lively, conversational delivery with audible syllable stress, natural pauses, and changes in emphasis. Listen for a curious question, a grounded explanation, and a clear change in energy at the reveal. Redo a preview if it sounds flat or the stress sounds forced.
- If available, use Video 42’s Jesse-stress take to hear the conversational phrasing described above. For a Jesse take, use the [Jesse profile](../../../voice/voice-profiles/bakit-nga-ba/jesse.json) with its matching reference transcript and leave `--instruct` unset. Check that the dry run reports `continuation=on`. When the episode specifies another voice, keep that voice and judge it against the delivery criteria above.
- Make a take-local `tts-input.txt` from the approved script. Add selective tuldik to guide pronunciation, such as `bútas`, `butás`, `hiláw`, and `mantikà`. Avoid adding middle-syllable acute marks to common *malumay* words that VoxCPM2 already reads naturally (e.g., `kalaban`, `nagutom`): extra internal accents can disrupt tokenization and push stress onto the final syllable (`ka-la-BÁN`, `na-gu-TÓM`). Reserve tuldik mainly for final-syllable *mabilis*/*maragsa* cues, glottal stops, or ambiguous pairs (`kíta` vs `kitá`), and remove the mark first if a marked word shifts stress. Keep the approved script and subtitle spelling intact.
- For the Video 42 starting settings, use VoxCPM2 with `--seed 4217 --num-step 24 --guidance-scale 1.75 --wpm 152 --min-seconds 25 --target-seconds 32 --max-seconds 36 --max-chars 560`. The WPM value plans batch boundaries. Judge actual pace from the audio.

## Unwritten Stories · Untold Stories Video 4

- Use the original [Sorry, Kevin narration master](../../../../untold-stories/video/4-sorry-kevin/narration.wav) as the delivery reference. Aim for a measured, conversational English read. Give tense details room to land, keep pauses where they build suspense, and let the delivery tighten as the stakes rise. Preview a passage that moves from setup into tension and compare it with the original by ear.
- For the Video 4 narrator, use `--ref-audio voice/voice-profiles/unwritten-stories/narrator_clean.wav --no-ref-text --num-step 24 --guidance-scale 1.75 --wpm 165` as a starting point. The [original narrator segment manifest](../../../../untold-stories/video/4-sorry-kevin/multivoice_segments/narrator/seg_104/narration_batches/manifest.json) records VoxCPM2, `narrator_clean`, 24 steps, and guidance 1.75. The 165 WPM setting plans batches. Cut at phrase or beat boundaries when the story calls for a shorter take.
- Honor the episode's chosen voice. When the script calls for separate characters, preview those lines with their assigned voices and review how they flow into and out of the narration.

## Preview, render, and hand off

1. Follow the chosen voice source above. Use a fresh output folder for each take. Run the shared runner with `--dry-run`, then `--preview`. Listen for consistent identity, natural emphasis, pronunciation and pace. For voice design, refine the instruction. For cloning, check likeness against the authorized speaker.
2. Render the full take after the preview passes review. The runner automatically creates a local [join QA report and flagged-section audio reel](../../../voice/README.md#automatic-cpu-join-qa); inspect the flagged seams first. Alignment refreshes the report with near-join script mismatch hints. No flags is not approval: listen through the stitched WAV and check joins, missing or repeated words, phrasing, and the ending.
3. Verify shutdown with `--status`. If the take's session remains active and is no longer needed, use `--stop-session <session>` and check status again.
4. Record the take and settings. Generate timing from the exact selected narration WAV against the approved script and review flagged words and timestamps before handing it to animation.
- For statement intonation, measure pitch near punctuation and inspect the actual syllable boundaries. A rising comma may link clauses naturally. Preserve expressive questions and calls. If a word is pronounced correctly but its pitch is wrong, try a small local pitch adjustment and check the transition. For recurring stress errors, use a take-local pronunciation cue or a familiar equivalent and regenerate timing after edits.
