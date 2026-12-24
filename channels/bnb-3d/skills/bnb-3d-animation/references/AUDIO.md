# Score, Foley, and embedding

## Board audio with the picture

At each story beat, decide what the viewer should hear first. Let the opening sound come from the action in frame. Give the reveal room by thinning the score or leaving a pause, and use a stronger accent only when the picture earns it. For a looping script, test the narration, last visible action, and music seam together. Hold silence if it gives a line or reaction more weight.

For a warm everyday explainer, start with a sparse instrumental such as felt piano, rounded bass, and soft percussion. Shift energy where the story turns. Favor a specific sound for a prop over a generic transition. Build direction from the approved scene, its location, and the listener's distance. A sip, a clack inside a nearly empty cup, and a fountain stream have different attacks and tails. Ordinary camera movement can stay quiet.

Use the Sound skill for newly generated instrumental beds, Foley, and ambience. Match the bed to the measured duration and describe the musical changes, silences, and ending seam. Generate effects separately from the voice and the score. Include quiet around isolated sounds so the first real transient can be located and moved to the frame of contact. Use authorized local recordings when the user supplies them or grants access to a library.

## Build the track

1. Lock the dry narration WAV. From the timed render, mark the visible contact, start of a sustained action, and release. Read the actual rendered timing, including the moment an object reaches a hand, the straw reaches the mouth, or the stream reaches the cup.
2. Copy [cues.json](../assets/cues.json) into the episode's `sound/` folder beside the source recordings. Use the example values as starting levels. `music` and `foley` are files relative to the cue sheet. `clips` maps names to source start and end seconds within the Foley recording. A row in `cues` is `[clip, episode start seconds, target RMS dBFS, pan, playback speed]`. Pan runs from `-1` to `1` and `1` is the original playback speed. Remove a cue if the sound has no corresponding visible or narrative event.
3. Trim source lead-in so the actual attack reaches the picture cue. Give overlapping effects room with level and pan, then keep the music below the voice. The mixer applies speech-based ducking and a peak trim if needed. Fit the bed to the timeline before mixing. If an intentionally quiet tail is needed, include the silence in its supplied WAV. An omitted music file or empty Foley cue list keeps that layer silent.

From the studio root, use the [mixer](../scripts/mix_audio.py). It uses NumPy, SciPy, and SoundFile, and writes a fresh stereo 48 kHz PCM master the length of the narration.

```powershell
$episode = 'productions/bnb-3d/<number-slug>'
$take = Join-Path $episode 'jesse-take'
$public = 'channels/bnb-3d/animation/public/<number-slug>'
python -X utf8 channels/bnb-3d/skills/bnb-3d-animation/scripts/mix_audio.py "$take/narration.wav" "$episode/sound/cues.json" "$public/mix.wav"
```

## Embed the track and review playback

Set the render props to the measured shot starts, the dry narration duration in seconds, and the mix path relative to Remotion's `public/` directory.

```json
{
  "starts": [0, 3.18, 8.72],
  "seconds": 12.14,
  "audio": "<number-slug>/mix.wav"
}
```

The [composition starter](../assets/Episode.jsx) mounts the mix with Remotion's `Audio` and `staticFile`. The mix already contains the approved voice. Mount it once. Use the dry narration for alignment and caption timing. For a later sound-only revision with the picture already approved, FFmpeg can stream-copy the picture and replace its audio with the final mix.

From `channels/bnb-3d/animation`, pass the props for both review and delivery.

```powershell
npx remotion render src/index.jsx <CompositionId> out/review.mp4 --props=<mix-props.json> --scale=0.6666666666666666 --gl=angle
npx remotion render src/index.jsx <CompositionId> out/final-2k.mp4 --props=<2k-props.json> --scale=1.3333333333333333 --gl=angle
```

Set `canvasWidth: 1440` in the 2K props. Review the **exported MP4** at phone size and with sound. Listen at the opening, over dense narration, at each featured contact, and across the loop. Keep the voice intelligible and compare the important sounds in mono. Fix masking by lowering or pausing competing layers before turning up effects. Move any late or early transient to the measured contact. Check stereo audio, duration, clipping, and full decode. Technical checks confirm the track and timing. Record whether you could listen to the actual export.

In the softdrinks episode, the ice rattle at 22.03 s followed the visible shake, the fountain stream began with the pour, and its first release left room for the narration. The approved 2K export kept those cues on the same timeline.
