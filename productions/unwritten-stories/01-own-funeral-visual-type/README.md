# Funeral episode — narration-synced audio review build
Source: `SCRIPT.md` (1053 exact spoken words) and `voiceover/narration.wav` (48 kHz mono PCM, `386.824 s`, VoxCPM2 multi-speaker cast). `timing.json` is built from waveform-reviewed `faster-whisper` (`small.en`) alignment (`0` script mismatch spans, `0` timing issues, `163.3 WPM`, `84` shots, `213` captions). The prior `timing.estimated.json` (`371.65 s`, 170 WPM) is preserved for reference only.

Audio: `sound-design/build_sound.py` synthesizes 48 kHz stereo 24-bit stems (`music.wav`, `ambience.wav`, `foley.wav`) and loudness-normalizes `sound-design/Own-Funeral-mix.wav` (`-15.51 LUFS` integrated, `-1.49 dBTP`). See `sound-design/sound-design.md` and `sound-design/events.json` for cue timings and pending listening checks.

Serve the repo root over an HTTP Range-capable (`206 Partial Content`) server and open `productions/unwritten-stories/01-own-funeral-visual-type/index.html` to play/seek the synced audio + picture with caption and mute toggles. Run `node render.mjs --samples-only` to verify shots, captions, and seek determinism, or `node render.mjs` to encode `01-own-funeral-synced.mp4` with the mixed audio track muxed in (AAC 192 kbps stereo).

December 24 environment and repetition pass: see DESIGN_REVIEW.md; environment-design.js and camera-design.js are episode-local. For all 84 still midpoint samples, run node render.mjs --samples-only --audit; use CHROMIUM_BIN and LD_LIBRARY_PATH for an alternate installed Chromium runtime. Full video rendering remains deferred until requested.

Final in-scene typography pass: see `VISUAL_TYPE_REVIEW.md`.
