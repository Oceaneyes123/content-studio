# Narration timing

Pass the approved script and the exact final PCM narration WAV. Use the spoken track you intend to animate against, including its edits and pauses. The command writes UTF-8 `timing.json`, `timing.srt`, and `asr_raw.json` beside the WAV unless `--out` is set.

- `timing.json` follows the [timing schema](../schemas/timing.schema.json). All times are seconds from the start of the WAV. Word ranges are zero-based with an exclusive end. The SHA-256 values identify the source audio and script.
- `timing.srt` contains draft subtitle cues. The JSON also includes individual word times for visual and caption timing.
- `asr_raw.json` is the Whisper transcript with measured word times. `--asr-json` replays a timestamp cache that matches the WAV hash. It also accepts the existing claude-animated cache format.

Matching tokens use the script’s spelling and punctuation. The matcher ignores case, punctuation, and diacritics for comparison. Unmatched tokens keep their observed text and timestamps. `mismatches` lists the affected script and ASR spans. `word_timing_issues` lists zero-length or overlapping words. Listen against the WAV, check pronunciation and subtitle breaks, and resolve flagged spans before handing off the timing. To regenerate both output files after a transcript correction, edit a copy of the raw cache using the audio as evidence, then pass that copy with `--asr-json`.
