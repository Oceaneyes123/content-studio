# Score, Foley, and embedding

## Board audio with the picture

At each story beat, decide what the viewer should hear first. Let the opening sound come from the action in frame. Give the reveal room by thinning the score or leaving a pause, and use a stronger accent only when the picture earns it. For a looping script, test the narration, last visible action, and music seam together. Hold silence if it gives a line or reaction more weight.

## Build the track

1. Lock the dry narration WAV. From the timed render, mark the visible contact, start of a sustained action, and release.
2. Copy [cues.json](../assets/cues.json) into the episode's `sound/` folder beside the source recordings. `music` and `foley` are files relative to the cue sheet. `clips` maps names to source start and end seconds within the Foley recording. A row in `cues` is `[clip, episode start seconds, target RMS dBFS, pan, playback speed]`.
3. Trim source lead-in so the actual attack reaches the picture cue. Keep the music below the voice; the mixer applies speech-based ducking and a peak trim if needed.

From the studio root, run the [mixer](../scripts/mix_audio.py) (uses NumPy, SciPy, and SoundFile, writes stereo 48 kHz PCM):

```powershell
$episode = 'productions/bnb-pro/<number-slug>'
$take = Join-Path $episode 'jesse-take'
$public = 'channels/bnb-pro/animation/public/<number-slug>'
python -X utf8 channels/bnb-pro/skills/bnb-pro-animation/scripts/mix_audio.py "$take/narration.wav" "$episode/sound/cues.json" "$public/mix.wav"
```

## Embed the track and review playback

Set the render props to the measured shot starts, dry narration duration in seconds, and mix path relative to Remotion's `public/` directory:

```json
{
  "starts": [0, 3.18, 8.72],
  "seconds": 12.14,
  "audio": "<number-slug>/mix.wav"
}
```

From `channels/bnb-pro/animation`, pass the props for review and delivery:

```powershell
npx remotion render src/index.jsx <CompositionId> out/review.mp4 --props=<mix-props.json> --scale=0.6666666666666666 --gl=angle
npx remotion render src/index.jsx <CompositionId> out/final-2k.mp4 --props=<2k-props.json> --scale=1.3333333333333333 --gl=angle
```

Set `canvasWidth: 1440` in the 2K props. Review the exported MP4 at phone size and with sound.
