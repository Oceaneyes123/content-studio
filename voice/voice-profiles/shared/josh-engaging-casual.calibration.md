# Josh — VoxCPM2 clone calibration

- **Decision:** **Continuation** (`continuation=on`, no `--instruct`)
- **Chosen by:** Listener (2027-01-02)
- **Profile:** `voice/voice-profiles/shared/josh-engaging-casual.json`
- **Reference audio:** `josh-engaging-casual.mp3` (28.839s, MP3 132.7 kbps)
- **Reference SHA-256:** `7bddcf168f2da8bf3969507e95f755a350659dddcae980dde2d532c3cae83441`
- **Transcript source:** Opening 76 words of `productions/unwritten-stories/what-if-sell-your-memories/SCRIPT.md` (`L5-L25`, `SELL` lowercased to `sell`), verified by direct listening and CPU alignment against `josh-engaging-casual.mp3`.
- **Language:** English
- **Model:** `openbmb/VoxCPM2` (`voxcpm==2.0.3`, Google Colab CLI)
- **Tested settings:** `--seed 4217 --num-step 32 --guidance-scale 1.5 --wpm 155 --min-seconds 20 --target-seconds 32 --max-seconds 40 --max-chars 600` (single batch, 76 words, 457 chars)
- **Winning prompt:** None (leave `--instruct` unset so continuation stays enabled)

## Rejected alternative

- **Directed (`continuation=off`):** `"Read this in a measured, conversational English storytelling voice. Give tense details room to land, let the question sound genuinely curious, keep pauses natural, and settle quietly on the last line."`
  - Ran faster (`25.237s`, ~181 WPM vs `27.685s`, ~165 WPM) and brighter (median `133.8 Hz` vs `117.7 Hz`; original `121.2 Hz`), and dipped on `"Are we going on a trip?"` (`176 → 156 Hz`) rather than rising (`175 → 198 Hz` in continuation).

## Comparison artifacts

- Level-matched A/B/C (−22 LUFS, 1.0s gaps, `83.761s`): `productions/unwritten-stories/what-if-sell-your-memories/josh-clone-calibration/josh-original-vs-continuation-vs-directed.wav`
  - `0.000s` — original (`josh-engaging-casual.mp3`, `28.839s`)
  - `29.839s` — continuation (`continuation/narration.wav`, `27.685s`)
  - `58.524s` — directed (`directed/narration.wav`, `25.237s`)
- Individual takes:
  - `productions/unwritten-stories/what-if-sell-your-memories/josh-clone-calibration/continuation/narration.wav` (`config_hash`: `14f653bb16c6b61e`)
  - `productions/unwritten-stories/what-if-sell-your-memories/josh-clone-calibration/directed/narration.wav` (`config_hash`: `bf5d8ee17857ae7e`)
- Alignment note: All 76 spoken words matched in both takes (only numeral formatting diffs: `$1,000.`/`20`/`$6,000.`). Continuation's ASR appended a zero-duration hallucination (`"I'll see you in the next video. Bye."` at `27.52s`, tail RMS `−50.5 dBFS`); not present in the audio.

## Next step

Reuse continuation for a fresh-text preview (different passage from the reference) to confirm likeness, pacing, and intonation transfer before rendering full narration.
