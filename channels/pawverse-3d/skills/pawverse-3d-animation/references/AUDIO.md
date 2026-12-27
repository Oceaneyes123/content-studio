# Score, Foley, and embedding

## Board audio with the picture

At each story beat, decide what the viewer should hear first. Let the opening sound come from the pet or prop in frame (collar jingle, paw taps on wood, ceramic bowl nudge, soft rain on a porch). Give the emotional reveal room by thinning the score or holding a beat of silence, and let the warmer chord bloom only after the picture earns it.

For a wholesome pet short, start with a warm, intimate instrumental such as felt piano, acoustic guitar, or soft strings. Keep transitions organic; favor specific pet/prop Foley over generic whooshes.

## Build the track

1. Lock the dry English narration WAV (Jesse). From the timed preview, mark visible contacts in seconds (paw landing, bowl sliding, door click, soft whimper or purr).
2. Copy [cues.json](../assets/cues.json) into the episode's `sound/` folder beside the source recordings. `music` and `foley` are relative to the cue sheet. `clips` maps names to source `[start, end]` seconds inside the Foley WAV. Each row in `cues` is `[clip, episode start seconds, target RMS dBFS, pan, playback speed]`.
3. Trim source lead-in so the actual attack hits the visual contact. Keep the music under the voice; the mixer applies speech-based ducking and a peak trim if needed.

From the studio root, run the [mixer](../scripts/mix_audio.py) (uses NumPy, SciPy, and SoundFile; writes a stereo 48 kHz 24-bit PCM master matching the narration length):

```powershell
$episode = 'productions/pawverse-3d/<number-slug>'
$take = Join-Path $episode 'jesse-take'
$public = 'channels/pawverse-3d/animation/public/<number-slug>'
python -X utf8 channels/pawverse-3d/skills/pawverse-3d-animation/scripts/mix_audio.py "$take/narration.wav" "$episode/sound/cues.json" "$public/mix.wav"
```

## Embed the track and review playback

Pass the measured shot starts, dry narration duration in seconds, and mix path relative to Remotion's `public/` directory:

```json
{
  "starts": [0, 3.18, 8.72],
  "seconds": 38.40,
  "audio": "<number-slug>/mix.wav"
}
```

From `channels/pawverse-3d/animation`, render only when explicitly requested:

```powershell
npx remotion render src/index.jsx <CompositionId> out/review.mp4 --props=<mix-props.json> --scale=0.6666666666666666 --gl=angle
npx remotion render src/index.jsx <CompositionId> out/final-2k.mp4 --props=<2k-props.json> --scale=1.3333333333333333 --gl=angle
```

Set `"canvasWidth": 1440` in the 2K props. Review the exported MP4 at phone size with sound.
