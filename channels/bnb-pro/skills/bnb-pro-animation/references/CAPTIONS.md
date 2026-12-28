# Bakit Nga Ba Pro caption style

Uses the bundled [StudioSubtitles and grouping helper](../../../animation/src/Subtitles.tsx).

- One or two words per single-line card (up to 18 characters, split at punctuation or gaps > 0.22 s).
- Uniform white heavy geometric sans (weight 900), dark outline, soft shadow, brief entry pop.
- Centered at `76%` of frame height with `9%` side margins (`captionTopPercent` adjustable in `72–80%` if needed).

## Wire the captions

Pass reviewed `captionWords` in the render props (`word`, `start`, `end` in seconds from the final dry narration WAV aligned against `SCRIPT.md`):

```json
{
  "captionWords": [
    {"word": "Bakit", "start": 0.08, "end": 0.32},
    {"word": "nga", "start": 0.32, "end": 0.47},
    {"word": "ba?", "start": 0.47, "end": 0.73}
  ]
}
```

Leave `captionWords` empty for a captions-off cut.
