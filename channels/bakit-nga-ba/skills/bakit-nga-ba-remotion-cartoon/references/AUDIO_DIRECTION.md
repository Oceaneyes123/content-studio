# Audio direction

Run audio_lib commands from the skill folder. Other animation commands run from channels/bakit-nga-ba/animation.

## Compose from the picture

Plan sound on the [storyboard](PREPRODUCTION_GUIDE.md#board-the-sound). Once animation timings are locked, adapt the [warm starter](../templates/audio-starter/warm.json) to the full narration duration and exact contacts. Rebuild after timing changes. Keep the [legacy pilot](../templates/audio-starter/pilot48.json) for reproducing the earlier comparison.

Use the warm style for new boards. Run the fetcher below to add quiet Kawai piano samples. Start with lower piano phrases, rounded bass and sparse muted Cajon. Reserve bright sounds for isolated accents. Develop the musical question with different endings, rests and chord changes. Adjacent sections carry eighth-note phase and allow overlapping tails. A gap resets the beat and allows previous notes to decay. Leave extra space for complete silence. Match ending harmony and pulse to the opening. The edge fade controls clicks only. For an audible restart, rewrite the turnaround or crossfade compatible sustained tails in the DAW, keeping attacks on beat.

On priority events use `duck_db` (start at 2–5), `hold` (seconds, default 0.10) and `mask`. Choose `bright` for lead and rhythm under coins, `body` for bass and harmony under heavy impacts, or `all` for a reveal. This selects stems by role. Listen for remaining frequency conflicts and rearrange before boosting effects. Set `vary` to true to rotate takes and subtly change speed. Keep the initial contact aligned. Prefer real material recordings over generic percussion when available.

For a 30–45 second style audition use the same picture, voice and effects. Set `compare_acoustic` to true on a warm sheet and supply `samples` with `guitar` and `strings` maps from MIDI root numbers to authorized local WAV paths, e.g. `{"guitar":{"60":"D:/audio/guitar-C4.wav"},"strings":{"60":"D:/audio/strings-C4.wav"}}`. Use several roots across the range. These recordings are separate from VCSL. A keeps the original backing, B uses the full warm mix, C replaces piano lead and harmony with guitar and strings. All receive the same loudness target. In this mode backing.wav and the main stems correspond to B. Record the preferred take after listening.

- Give the episode a short musical question. Change its ending at the reveal. Start a mystery with spare low answers, a discovery with bright rising intervals, or a nostalgic scene with a slower descending figure. Vary the harmony and rhythm between scenes. Leave gaps when a line needs room.
- Each section lists start, end, BPM, chord pitches, eighth-note melody pitches and intensity (0 to 1). Use MIDI numbers and null for rests. The first chord tone drives bass. Intensity above 0.5 adds harmony. At 0.7 and above warm and acoustic styles add Cajon. Sheets without a style retain legacy marimba and shaker. MIDI preserves note times for orchestration in a DAW.
- Copy relevant events from events.json. Anchor impacts to visible contact and layer a material sound, body and short consequence only when each helps. Use sec and pan (-1 to 1) per event. Each layer accepts type, offset in seconds, dur in seconds, linear gain, speed and bus (foley, accents or transitions). A plain event serves as its own layer. Use a whip only on an abrupt redirect. Keep ordinary camera travel quiet.
- Use the sample index group names or the eight legacy synth types in review.py. Audition recorded percussion as Foley substitutes. For location beds use [start, end, room/street/grill, linear gain]. These are stylized noise textures. Overlap adjacent scenes slightly and avoid masking consonants.
- Set each mix pair to gain dB and positive ducking depth dB. Reduce competing parts first. Audition bass on small speakers and protect short transients.

## Reproduce the legacy comparison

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

With compare_acoustic off, A combines original tracks. B uses the new score and physical effects. C adds accents, transitions and ambience. All three include narration and receive the same mastering process. The eight float stems include ducking. backing.wav contains C without voice before mastering. Never combine the narrated review with another voice track. Keep the legacy build_mix.py for its existing callers. Review outputs do not replace production media.

## Listening checks

Listen to dry narration, each musical part, Foley, accents, transitions and ambience. Then compare A/B/C at fixed volume with the picture. Check contacts within one frame, distinct repeated hits, intelligible Tagalog, musical continuity, room changes and pumping. Test headphones and a mono phone speaker. Check the loop on a complete episode. Record timestamps and playback devices. FFmpeg metrics alone cannot approve a mix.

Review movement and contact cues together. Place a sound on the visible impact, leave space for the reaction, and check the narration through the loop seam.
