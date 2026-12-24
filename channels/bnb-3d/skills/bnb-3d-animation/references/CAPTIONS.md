# Original Bakit Nga Ba caption style

Use the original page's [StudioSubtitles and grouping helper](../../../../bakit-nga-ba/animation/src/engine/compose/Subtitles.tsx). Copy that file as `Subtitles.tsx` next to the 3D [composition starter](../assets/Episode.jsx) so the 3D project can bundle it with its own Remotion dependencies.

- Use one or two words per single-line card. The starter targets up to 18 characters and splits at punctuation or gaps longer than 0.22 seconds. Keep an indivisible word intact. The original helper adds up to 60 ms of tail and clips it at the next card or at the end of the episode.
- Use uniform white in a heavy geometric sans at weight 900. The original component prefers Montserrat or Poppins and uses 62, 70, or 76 px based on line length at 1080 × 1920. It applies a 15 px dark outline, a soft shadow, and a brief entry pop from 92% through 103% to 100% scale. Preserve the approved script's casing. Use full-card emphasis through timing and placement.
- Center the caption card at 76% of frame height with 9% side margins. Allow the foreground action, hands, and diagrams to read above it. If a sustained composition needs a shift, set `captionTopPercent` within the 72–80% band after checking the actual frame.

## Wire the captions

Use `captionWords` in the render props. Each item has `word`, `start`, and `end` in seconds from the same final dry narration WAV used to time the animation. Check the alignment WAV hash and resolve word mismatches against the approved script before using the list. Align against `SCRIPT.md` for on-screen spelling. Keep pronunciation-only marks in the TTS copy.

```json
{
  "captionWords": [
    {"word": "Bakit", "start": 0.08, "end": 0.32},
    {"word": "nga", "start": 0.32, "end": 0.47},
    {"word": "ba?", "start": 0.47, "end": 0.73}
  ]
}
```

Render with the normal measured `starts`, `seconds`, and `audio` props. Leave `captionWords` empty for an approved captions-off version. Check the exported cut at phone size for readability, rendering at the start of each phrase, non-overlap at fast cuts, and the closing loop. Sample the longest card and a shot with foreground text or a key contact.
