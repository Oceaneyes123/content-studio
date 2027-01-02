# Voice design and cloning guide

Use the same process for every Content Studio channel. For Tagalog narration, check phrasing and syllable stress before committing to a full take.

For an original voice, skip reference preparation. Follow the [script and instruction workflow](../.agents/skills/google-colab/SKILL.md#voice-design-from-script-and-instructions-alone).

## Prepare the reference for cloning

1. Use your own voice or a recording the speaker has authorized for cloning. Check that the permission covers Google Colab when using the cloud workflow.
2. Pick a clean, single-speaker WAV or MP3 in the target language. Choose a passage with the conversational energy and phrasing you want in the episode. Avoid background music, heavy effects, and overlapping voices. Jesse’s existing Tagalog reference is about 14 seconds.
3. Listen against the reference transcript. Match the words actually spoken, including code-switches, repetitions, and omissions. If you trim the recording, trim the transcript to match. Keep the approved episode script separate.
4. Save the recording and its JSON profile together in `voice/voice-profiles/<channel>/`. Use the [Jesse profile](voice-profiles/bakit-nga-ba/jesse.json) as an example. A profile points to a reference recording and its transcript. It requires no model training.

## Choose the delivery mode

| Mode | When to use it | Runner settings |
| --- | --- | --- |
| Voice design | Create an original narrator from a script and description. Speaker identity can vary across passages. | Use `--instruct` alone with the script. Check `Voice=voice-design`, `ref=none` and `continuation=off`. |
| Transcript continuation | Start here for natural Tagalog rhythm when you have a reference that already sounds right. | Supply `ref_text` in the profile or via `--ref-text`. Leave `instruct` empty. The dry run should report `continuation=on`. |
| Style-guided cloning | Audition it when you want a different delivery, such as a curious opening or a deliberate pause before a reveal. | Supply a short `--instruct` or set `instruct` in the profile. A style instruction switches off transcript continuation in this runner. |

For an A/B check, use the same excerpt, reference, seed, sampling settings, and batch boundaries. Change one treatment at a time. Compare natural phrasing, dialect, voice likeness, and pace by ear. A pitch reading or a transcript match can help diagnose a problem. Neither evaluates how natural the delivery sounds.

## Prepare pronunciation

Both Bakit Nga Ba channels and future Tagalog projects use the [shared stress dictionary](tagalog-stress.json). From the studio root, prepare a fresh TTS input inside the voice take folder.

```powershell
$episode = 'productions/bnb-3d/my-episode'
python -X utf8 -m voice.tagalog_stress "$episode/SCRIPT.md" "$episode/jesse-take/tts-input.txt"
```

- Review the pronunciations printed by the command and choose the correct sense in the generated copy. Existing marks are preserved. Use `tts-input.txt` for synthesis and `SCRIPT.md` for alignment and captions.
- To extend the dictionary, give the plain word a source and either `apply` for a selective default or `review` for context-dependent readings. Verify derivatives separately. Keep take-specific phonetic spellings in the take copy.
- Add tuldik selectively. Use **bútas** for a hole and **butás** for having a hole. Use **mantikà** for cooking oil. Avoid middle-syllable acute marks on common *malumay* words that VoxCPM2 already pronounces cleanly (such as `kalaban` or `nagutom`), since internal accents can shift stress to the last syllable; if a marked word sounds over- or mis-stressed, test removing the mark first. Keep stress marks and phonetic spellings in the TTS copy. [Butas](https://diksiyonaryo.ph/search/butas) · [Mantika](https://diksiyonaryo.ph/search/mantika) · [Tagalog scripting guide](../skills/scriptwriting/educational/tagalog-guide.md#tuldik-for-tts)
- Read the full sentence aloud before testing. Check names, final glottal stops, and shifts between Tagalog and English in context. If a word still comes out wrong, change one pronunciation cue and audition that sentence again.

## Preview and render on Colab

Run from the Content Studio root with Python 3.12+ and an authenticated Colab CLI. The Windows runner can use the CLI through WSL. The example below is for Bakit Nga Ba. Use the [Google Colab skill](../.agents/skills/google-colab/SKILL.md) for each channel's delivery reference and settings. Replace the example episode path and use a fresh output folder for each take.

```powershell
$episode = 'productions/bakit-nga-ba/my-episode'
$take = Join-Path $episode 'jesse-take'
$script = Join-Path $take 'tts-input.txt' # Prepare and review this copy before rendering.
$profile = 'voice/voice-profiles/bakit-nga-ba/jesse.json'
$session = 'bnb-my-episode-jesse'
$renderArgs = @(
  $script, '--profile', $profile, '--session', $session,
  '--seed', '4217', '--num-step', '24', '--guidance-scale', '1.75',
  '--wpm', '152', '--min-seconds', '25', '--target-seconds', '32',
  '--max-seconds', '36', '--max-chars', '560',
  '--output', (Join-Path $take 'narration.wav'),
  '--batches-dir', (Join-Path $take 'narration_batches')
)

python -X utf8 -m voice.colab.render_narration_colab @renderArgs --dry-run
python -X utf8 -m voice.colab.render_narration_colab @renderArgs --preview
```

Play `narration_batches/batch_001.wav` and compare it with the reference. Choose a preview batch with a question, a full explanatory sentence, and a pronunciation challenge when possible. If it passes review, run the full job.

```powershell
python -X utf8 -m voice.colab.render_narration_colab @renderArgs
python -X utf8 -m voice.colab.render_narration_colab --status
```

The batch settings above aim for roughly 30 seconds at sentence boundaries. The duration in the dry run is an estimate. Measure the batch WAVs and stitched take before deciding whether to adjust pace or split a troublesome section.

The runner stops the session by default. To reuse a preview VM, pass `--preview --keep` on the preview and `--reuse` on the full run with the same session name and render arguments. If you abandon the audition or the session stays active after a failure, stop that specific session with `--stop-session $session` and check `--status` again.

## Audition repeated Tagalog sentence patterns

For BNB Pro Jim, start with the Jim Casual profile and its matching transcript. Use continuation, seed 4217, 32 steps and guidance 1.5. Keep the setup, reaction and consequence in one preview when they belong together. Dry-run with `--wpm 144 --min-seconds 28 --target-seconds 43 --max-seconds 50 --max-chars 770` and check that the passage fits. A single seed is reused at every batch boundary.

Compare the same words at matched listening levels. In a separate TTS copy, try linking two scene-setting statements with a dash, leaving a beat before a reversal and keeping the consequence as a statement. Keep punctuation sparse. Listen for a carried thought, a pause that feels motivated, and a grounded final syllable. Check that Jim still sounds like himself. If the rhythm repeats inside one batch, try a different performance of that passage before editing pitch.

For a diagnostic, align each preview against the same original punctuation in its own folder. Install optional `praat-parselmouth` and run:

```powershell
python -X utf8 -m voice.sentence_pitch "$take/narration.wav" "$take/timing.json" --limit 8
```

Compare the first and last 300 ms of voiced pitch per sentence. Short sentences use smaller windows. Check ASR punctuation and boundaries first. A higher spread can come from one odd rise or a pitch tracking error. Use the timestamps to audition repeated patterns, never as a target for automatic pitch changes.

## Automatic CPU join QA

Every full Colab narration stitch now runs a local heuristic scan on the **exact final WAV**, including when all batches are cached. No further GPU inference, network calls, or credits are needed. It saves these private, gitignored files next to the take, inside `narration-join-qa/` (named after the WAV stem):

- `stitch.json`: source SHA-256 and actual sample ranges, including resampling, gaps and overlaps.
- `report.json`: every join with source timestamp, measured metrics, individual flags and a 0–100 review-priority score (not a probability or quality grade). A missing pitch measurement is reported as null, not as a pass.
- `review.wav`: only flagged sections, 2 seconds on each side of each seam plus the seam itself, with 400 ms separation. The JSON maps reel offsets to the original narration. If nothing is flagged, there is no review WAV.

The scan compares active levels, estimated fundamental frequency, coarse spectral shape (not a speaker-identity model), batch expected-text pace, near-seam quiet, abrupt sample steps/loud edges and clipping proximity. Legitimate acting, breath, pitch changes and intentional pauses may be flagged. Word rates include pauses and assume the expected batch text was spoken; they are only a pace proxy. Thresholds are starting heuristics, not trained or validated ratings.

After standard CPU Whisper alignment, an existing report refreshes with possible extra/repeated, missing or mismatched words near individual joins. The scan does not run another ASR model. To manually recheck a take, or use timing from a custom alignment folder:

```powershell
python -m voice.join_qa "$take/narration.wav"
python -m voice.join_qa "$take/narration.wav" --timing "$take/timing.json"
```

A timing file must match the exact WAV hash. Without timing, word accuracy is explicitly **not checked**. To skip the automatic acoustic scan at render time, pass `--skip-join-qa`; the stitch receipt is still saved, and an explicit scan can run later. No narration edits are made automatically.

For an older unprocessed take, recover exact join positions from the original batch manifest and the actual stitch settings (example uses default gap/bit depth):

```powershell
python -m voice.join_qa "$take/narration.wav" --legacy-manifest "$take/narration_batches/manifest.json" --gap-ms 180 --wav-bits 16
```

For zero-gap joins also set the original `--crossfade-ms`. Legacy recovery refuses to guess if re-stitching cannot reproduce the decoded master, such as after a manual edit or denoise. A newly stitched take records boundaries automatically, including after the runner's optional denoise. Preserve its receipt; re-stitch and re-align after edits.

Listen to the short flagged reel first, inspect the original timestamps, then audit natural delivery and emotional fit. A zero-flag report is **not** human approval and does not replace reviewing the approved take against the script. Run `python -m unittest voice.test_join_qa alignment.test_workflow` from the studio root for regression tests.

## Review and hand off the selected take

- Listen through the full WAV at normal playback speed. Check missing or repeated words, stressed syllables, the joins between batches, clipped consonants, level jumps, and the ending. If a problem stays within one sentence or batch, audition that portion before regenerating the rest. Review any replacement in context.
- Record the profile, model, delivery mode, batch settings, measured duration, and listening notes. Calculate actual WPM as spoken words × 60 ÷ WAV duration in seconds. State whether that duration includes pauses.
- Align the exact chosen WAV against the approved script. Review automated mismatches and caption breaks against the audio. Word timestamps locate speech for edits and animation. They measure timing only. Check syllable stress by listening. Regenerate timing if the master WAV changes.

```powershell
python -X utf8 -m alignment.align_narration --script "$episode/SCRIPT.md" --audio "$take/narration.wav" --language tl
```

Hand off the approved script, the selected narration WAV, and reviewed timing. The [timing guide](../alignment/README.md) explains the draft subtitle file and how to replay corrected alignment data.
