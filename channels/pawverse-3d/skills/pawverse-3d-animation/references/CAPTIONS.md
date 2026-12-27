# Caption style

Use the shared [StudioSubtitles and grouping helper](../../../../bakit-nga-ba/animation/src/engine/compose/Subtitles.tsx). Copy that file as `Subtitles.tsx` next to your episode's [Episode.jsx](../assets/Episode.jsx) so `pawverse-3d` bundles it cleanly with its own Remotion dependencies.

- One or two words per single-line card (up to 18 characters, splitting on punctuation or gaps longer than 0.22 seconds). Keep indivisible words intact.
- Uniform white in a heavy geometric sans at weight 900 with a dark outline, soft shadow, and brief entry pop. Preserve the approved English script's casing.
- Center the caption card at 76% of frame height with 9% side margins so pets, props, and eye contact read clearly above it. Adjust `captionTopPercent` within 72–80% if a low-angle pet shot needs extra clearance.

## Wire the captions

Pass `captionWords` in render props from the reviewed English alignment (`--language en`) of the final dry narration WAV:

```json
{
  "captionWords": [
    {"word": "Every", "start": 0.08, "end": 0.31},
    {"word": "night", "start": 0.31, "end": 0.58}
  ]
}
```

Leave `captionWords` empty for a captions-off preview. Check phone-size readability, phrase onset timing, and non-overlap across fast cuts.
