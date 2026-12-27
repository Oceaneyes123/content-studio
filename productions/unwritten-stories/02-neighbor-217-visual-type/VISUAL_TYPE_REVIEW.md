# Neighbor — scene-embedded typography only

Separate version from `02-neighbor-217-acting`; `index.html` is the playable draft. No narration subtitles, header overlay, script, shot/timing values, geometry, performance, camera choreography, handheld motion or story evidence changed. `scene-type.js` is copied from the verified Funeral typography pass; no font download, no audio, no MP4, no publishing.

- Room 12/11 hallway plates and door leaf plaques: angular plaque lettering, bevel frame.
- WELCOME HOME floor mat: native square-ish surface, strong geometric uppercase text and trimmed border.
- 2:16 and 2:17 digital clock: seven-segment bevel polygons, distinct lit digits and restrained inactive segments.
- VOICE MEMO / 2:17 AM: angular display lettering and original waveform glyph sequence transformed to geometric bars/dots.
- MISSED CALL / Oliver / 2:17 AM: larger screen-native typography with unchanged case and values.
- RESIDENT MAIL, MAIN breaker label, INVENTORY / MONDAY: room-appropriate printed signs and paper texture; native aspect ratios to avoid stretching.

Browser verification via `verify.mjs` (only the source URL changed): passed exact 983-word script and 346.941-second timing, 94 midpoint frames and 94 unique camera recipes, 135 caption cards and header geometry, 252 acting probes / 161 contacts / 115 physical contacts, zero out-of-range targets / zero close actor pairs, maximum wrist target deviation 4.739 cm. 94-shot camera motion audit passed 376 coarse and 77 fine 24fps intervals, min 0.148mm and max 0.964mm fine interval movement. Reverse seek deterministic; four distinct motion samples; no page errors. `acting-contact-report.json` and `camera-motion-report.json` are byte-identical to baseline, as are script, timing, `index.html` and `handheld-camera.js`. `worlds.js`'s caption/animation suffix and `story-acting.js`'s acting suffix are byte-identical. Actual comparison frames inspected: room plaque, breaker, mat, clock at both times, inventory, voice memo, missed call. See `visual-type-review.jpg`. Earlier camera/framing and tiny background signage remain as authored; not a full creative playback review.

## Overlay-free export

`02-neighbor-217-1080p-clean.mp4` is a 1920×1080 H.264 export at 24 fps, 347.25 seconds. The preview starts with captions off. The export omits narration captions, the top-left series panel, and the top-right shot panel. Scene lettering remains visible.

HyperFrames 0.10.68 check, 14 channel tests, and full FFmpeg decode passed. Frames at 0:02, 2:50, and 5:45 confirm the overlays are absent. The original and clean exports have matching AAC stream hashes. Visual review covered sampled frames.

- `timing.json` SHA-256: `f44a17bdaf08016e6b57edd60450d02434f3284c1435c5775a1352cf0cf687b3`
- `sound-design/Neighbor-217-mix.wav` SHA-256: `5296ce97dafd542258c7d9d4a14324aa981dc1f6de10592a564c6636de026d4d`
