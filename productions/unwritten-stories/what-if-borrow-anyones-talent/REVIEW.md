# Silent clay draft review

**Status:** runnable draft for creative review, not publication-approved. 1023 narration words, 185 sentence shots, 372 seconds (6:12) at 165 WPM. Real voice timing and final audio are deliberately absent. No full MP4 render.

## Passing checks

- `node verify-board.mjs`: exact script fingerprint, identical narration coverage, continuous half-open word/time ranges, 185 shots, four cycles of 93.09 / 84.00 / 90.91 / 104.00 seconds; six defined camera/ability transition assertions and exact one-hour daily rule state. This is a static writing/board contract check, not final A/V alignment.
- `node --check` for scene, worlds, choreography, player and verifier code.
- Real Chromium/WebGL (software renderer, 640×360 internal review resolution) mounted the 16:9 player and 185-shot timeline with no page errors. The first font-less container run exposed missing text; reran with configured system fonts to visually inspect readable in-world rule and audition/award displays.
- Evaluated all 185 shots at 12%, 50%, and 88% of their individual spans. 807 planned IK wrist-target samples; zero unreachable targets or residual above 1e-6 world units in that check. Camera lock and planned movement checks: zero unintended camera/target drift in locks and zero zero-motion moving-shot samples. These checks cover sampled joint reach and evaluated camera transforms only; they do not certify finger-pad contact, mesh nonintersection, foot pressure, or subjective camera craft.
- 43 actual rendered stills sampled from opening through final payoff, visually reviewed as contact sheets. Five representative reverse seeks (S185, S144, S108, S054, S001) returned pixel-identical canvas images against the earlier same-time screenshot. Playback control and paused composition timeline available.
- Fixed opening reaction occlusion, device-edge grip, tap reach, shock-hold camera target drift, background wall crossing at final wide, and blank container-font evidence. Final follow-up re-rendered six critical views (S156, S164, S181, S182, S183, S185), then re-rendered S156/S181 after raising the physical score rest. No page errors or failed reach targets in either follow-up. Final visual inspection confirmed the circled-score text, winner envelope, key-action echo, and concluding pair framing now read without the blocking geometry.

## Still open

This is an authoring-stage visual draft. The screenplay's finer actor gestures, exact fingertip key contact, hand/furniture intersection, label or paper readability in all 185 shots, foot placement, final lighting and unbroken normal-speed visual review require additional creative/physical QA against the exact future narration. A sampled render is not all-frames coverage. A few very short sentence shots intentionally reuse the same physical set or viewpoint with changed actions; the true narration alignment may call for regrouping. The full stage shows a limited seated panel/audience rather than a large animated crowd. No voice track, no music, no Foley, no final captions, no HyperFrames CLI export, no real render duration benchmark. User-private Creative Taste feedback not available in the clean checkout.

Next review: use the local player, inspect the art/acting and title promise before approving the episode. Once actual voice-over is available, align the exact WAV, review flagged boundaries and retime shot/acting cues; do not rename the provisional timing file to imply verified alignment.
