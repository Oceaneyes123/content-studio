# Voice profiles

## Unwritten Stories

Copied from `untold-stories/reference/voice/`. Use a reference file with `--ref-audio`.

- `narrator_clean.wav` is the narrator reference used in recent story renders. `narrator.mp3`, `Brady.mp3`, and `jayjay.mp3` are other source references.
- Cole, Devon, Kevin, and Maya each have a separate MP3 named for the character.

## Bakit Nga Ba

- `bakit-nga-ba/reid.json` and `reid.mp3` are the portable export of VoiceStudio’s Tagalog clone Reid (`5a14e5ad`). The JSON preserves the reference transcript and profile settings. Use `--profile voice/voice-profiles/bakit-nga-ba/reid.json` from the studio root.
- `bakit-nga-ba/reid-expressive.json` uses the same recording with style direction for a more expressive Tagalog read. See the [channel audition](../../channels/bakit-nga-ba/README.md#audition-a-more-expressive-read).
- [Nolan](bakit-nga-ba/nolan.json) uses `nolan.mp3` and its supplied Tagalog transcript. Pass the profile without a style instruction to use transcript continuation.
- [Jesse](bakit-nga-ba/jesse.json) uses `jesse.mp3` and the same Tagalog reference passage for transcript continuation.
- `ganito-kasi-yan.wav` and `tigbauan.wav` are pronunciation references copied from `claude-animated/references/`.
