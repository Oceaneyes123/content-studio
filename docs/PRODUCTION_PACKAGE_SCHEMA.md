# Production package contract draft

P2 will publish JSON Schemas with the first package exporter. A package directory contains `manifest.json`, `brief.md`, `research.md`, `script.md`, `script.json`, `narration.wav`, `word-timings.json`, `segments.json`, `subtitles.srt`, `subtitles.vtt` and `assets/`.

The manifest has a schema version, production ID and revision, channel ID, platform, format, language, aspect ratio, resolution, target frame rate, actual audio duration in milliseconds, script/audio/alignment version IDs and speaker metadata. The artifact map contains relative paths and SHA-256 checksums. JSON timing uses integer milliseconds for words, sentences and segments. Entries reference speakers by ID where applicable.

Validate schema, version support, checksums, path containment, timeline order, audio bounds and transcript mismatches before sending to an engine. Write new immutable revisions via a temporary location and atomic rename. Script changes make dependent audio, alignment, storyboard and animation revisions outdated and preserve approved files.
