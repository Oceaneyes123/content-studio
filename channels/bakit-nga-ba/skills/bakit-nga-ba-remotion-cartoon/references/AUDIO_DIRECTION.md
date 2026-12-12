# Audio direction

Run audio_lib commands from the skill folder. Other animation commands run from channels/bakit-nga-ba/animation.

## Compose from the picture

Lock narration, frame count and the visual event timeline first. Copy the [episode 48 cue sheet](../templates/audio-starter/pilot48.json) to the production directory and replace its timings. Preserve exact seconds from the episode plan. Rebuild after any timing change.

- Give the episode a short musical question. Change its ending at the reveal. Start a mystery with spare low answers, a discovery with bright rising intervals, or a nostalgic scene with a slower descending figure. Vary the harmony and rhythm between scenes. Leave gaps when a line needs room.
- Each section lists start, end, BPM, chord pitches, eighth-note melody pitches and intensity (0 to 1). Use MIDI numbers and null for rests. The first chord tone drives bass. Intensity above 0.5 adds harmony and 0.7 adds shaker. Leave a section gap for an optional musical pause. This sampler plays marimba and shaker. MIDI preserves note times for orchestration in a DAW.
- Copy relevant events from events.json. Anchor impacts to visible contact and layer a material sound, body and short consequence only when each helps. Use sec and pan (-1 to 1) per event. Each layer accepts type, offset in seconds, dur in seconds, linear gain, speed and bus (foley, accents or transitions). A plain event serves as its own layer. Use a whip only on an abrupt redirect. Keep ordinary camera travel quiet.
- Use the sample index group names or the eight legacy synth types in review.py. Audition recorded percussion as Foley substitutes. For location beds use [start, end, room/street/grill, linear gain]. These are stylized noise textures. Overlap adjacent scenes slightly and avoid masking consonants.
- Set each mix pair to gain dB and positive ducking depth dB. Reduce competing parts first. Audition bass on small speakers and protect short transients.

## Reproduce the comparison

From the skill directory with Python, FFmpeg on PATH and a dedicated environment, run the following once. The fetcher downloads pinned [Versilian Community Sample Library](https://github.com/sgossner/VCSL) CC0 recordings and verifies Git blob hashes. The shared cache and source index live in ../../animation/out/vcsl. Rebuild if the output cache is cleared.

```powershell
python -m pip install numpy scipy soundfile mido pyloudnorm
python audio_lib/fetch_samples.py
```

For an existing two-track episode, supply dry narration and the existing backing without voice. Choose a fresh review directory. The pilot uses the first 37.15 seconds.

```powershell
$p = "../../animation/public/48-mang-inasal-jollibee"
python audio_lib/review.py templates/audio-starter/pilot48.json "$p/narration.wav" "$p/audible-score-foley.ogg" ../../animation/out/new-review48
```

A combines original tracks. B uses the new score and physical effects. C adds accents, transitions and ambience. All three include narration and receive the same mastering process. The eight float stems include ducking. backing.wav contains C without voice before mastering. Never combine the narrated review with another voice track. Keep the legacy build_mix.py for its existing callers. Review outputs do not replace production media.

## Listening checks

Listen to dry narration, each musical part, Foley, accents, transitions and ambience. Then compare A/B/C at fixed volume with the picture. Check contacts within one frame, distinct repeated hits, intelligible Tagalog, musical continuity, room changes and pumping. Test headphones and a mono phone speaker. Check the loop on a complete episode. Record timestamps and playback devices. FFmpeg metrics alone cannot approve a mix.

Review movement and contact cues together. Place a sound on the visible impact, leave space for the reaction, and check the narration through the loop seam.
