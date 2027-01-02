# Production handoff — provisional silent animation

Scope: a complete sentence-level draft board and playable silent widescreen scene sequence. Script and design pending Dave's review; playback is not a final master. The estimated 165 WPM ranges are planning data only. Do not create or substitute final narration timing until the actual recorded WAV is aligned and reviewed. No audio, full-length rendered video, or external assets.

## Visual direction

Urban-clay-diorama: scene imports the shared PBR material library, original FK clay character library and graphic helper. Vinyl/clay skin, rounded features, glossy eye catchlights, sculpted hands, warm bounce and vignette-like motivated accent lighting with zero black ink outlines. Palette: warm cream, muted sage and timber practice studio; teal velvet and gold recital hall; desaturated indigo orchestra audition; warmer final hall. Cinematic 16:9. No burned-in script/captions, feature banners, or draft badges in the picture. The browser controls are outside the canvas.

Cast: the young adult student wears ochre and indigo; Daniel is older gray-haired teacher, sage shirt day one and navy formal jacket approximation for day two/three, gray trousers; rival has burgundy/copper clothing; judges are distinct silhouettes (one tie, two different haircuts). Stage geography holds: practice studio dual instruments separated by a small area with the phone, practice book, metronome and blue audition folder. Competition piano and jury table occupy stable opposing areas; rear aisle connects to judge view and entrance; participant seat stays empty until Daniel arrives. Orchestra shares the acoustic hall language but has blue curtains, a separate panel, a blue folder and 11:00 clock.

## Art and blocking contract

- Keys are individually modeled and depressed by time-derived hand targets. The ordinary player's sparse, irregular contact pattern differs from the borrowed pianist's faster coordinated passage. The mentor's disabled state visually hesitates with misplaced single keys, not a physical injury. No musical melody or sound is generated. Final echo uses the same close framing and key-row reference as the start.
- The phone is a physical modeled device showing only authorized in-story text. Borrowing UI, donor's name and ability, one-hour duration, schedule conflict, disabled stop, active/expired state, and untouched day-three balance all refer to the rule ledger. A short matched lock preserves legibility; other shots have deliberate movement/drift. No fake analytics, timer is story time rather than viewer elapsed time.
- The blue folder and green scholarship envelope recur; the marked score, empty chair, closed blue folder and appointment card make the consequence and recovery tangible. Paper and screen inserts are physical objects with actor depth or a nearby reaction wherever practical; locked evidence doesn't move the camera.
- Each shot has its own narration sentence, half-open word range and absolute time. Short sentence shots can be as brief as ~0.7s; keep camera and physical poses continuous within each adjacent group, use matched cuts on action, and review again against real speech. Logic and timing do not depend on frame-to-frame integration.
- No lips moving to narrator prose. Quoted dialogue gets brief directed expression movement only; no synthesized audio.
- Golden token is a small in-scene rule visualization, never an always-on debug HUD. Chairs, score, clocks, app UI and keys use episode-native geometry; the shared clay character rig remains the source of look.

## Playback

From repo root, install channel dependencies, then serve via HTTP:
```sh
npm ci --prefix channels/unwritten-stories
python3 -m http.server 8768 --bind 127.0.0.1
```
Open `http://127.0.0.1:8768/productions/unwritten-stories/what-if-borrow-anyones-talent/index.html`. The standalone local page exposes the same paused HyperFrames timeline (`window.__timelines`) and `window.episode.seek(seconds)` for visual inspection. In-browser playback at review resolution; `?width=1920` for production-size preview. No MP4 render.

Checks and limitations are recorded in REVIEW.md. Creative approval, final narration, word alignment, final captions, uninterrupted normal-speed viewing and production encode remain future work.
