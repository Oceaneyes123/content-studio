# quality-review field guide

## Establish scope

Identify export path, SHA-256, renderer and dependency versions, duration, dimensions, frame rate and audio streams. Compare approved script, voice, alignment, board and revision request with actual build inputs. If source changed after export, flag the mismatch. Keep older evidence separate.

Watch once without author explanations. Record what drew attention, when the clue became legible, what changed and which sounds were recognizable. Compare intended and actual understanding afterward. Distinguish sampled inspection, full decode and uninterrupted playback.

## Nine review passes

| Area | Evidence | Failure example |
|---|---|---|
| Story | Hook, logic, agency, payoff and knowledge order | Reflection reveals answer |
| Framing | Phone and desktop crop, hierarchy, depth | Caption hides evidence |
| Camera | Path clearance, axis and adjacent cut frames | Interrupted blend jumps |
| Lighting | Clean and graded pair, encoded shadows | Glare hides a label |
| Acting | Gaze, blink, support, contact and recovery | Lid moves without covering eye |
| Continuity | Wardrobe, owner, clock, set and props | Duplicate item after reverse |
| Graphics | Exact text, duration, safe areas | One-frame card passes text check |
| Sound | Isolated cues, full mix, mono and devices | Score mistaken for alert |
| Delivery | Start, tail, subtitles, pacing, seek and preview | CSS absent from export |

## Reproducible checks

From the channel directory run node --test shared/check.test.js. Inspect actual test coverage. Run the pinned HyperFrames check in the episode when authorized to create reports. On read-only audits inspect existing reports and note their revision and snapshot settings. Inspect streams with ffprobe and measure the encoded track with FFmpeg ebur128 and true peak enabled. Record findings alongside the listening report.

Check fonts, assets, imports and cross-episode paths from a clean inventory. Compare source hashes, half-open word ranges, actual audio duration, speaker turns and flagged spans. Inspect a contact sheet across every shot—upgraded from single shot-midpoint stills (`u = 0.5`) to mandatory **24fps burst strips (`0.5–1.0s` windows)** covering walk starts/stops, turns, seated transitions, and prop contacts. Include adjacent cut frames and the frame before, at and after each critical action. Compare paired frames 1.5–2 seconds apart in slow scenes. Watch complex motion at normal speed and slowly. Compare equal times after forward, backward and shuffled seeks.

Define each surface, socket, tolerance, unit and contact interval. Inspect signed gaps, planted foot travel (`<= 1.0 cm/frame` across 24fps walk windows), camera drift (`0.0` during `LOCKED_EVIDENCE`), caption-vs-prop/face rectangles, readable prop text baseline (`<= ±35°`), flat-insert runtime ratio (`<= 20%`, P1 if `> 30%`), forbidden bounds and prop owner intervals. Verify actual fingertip or shoe contact in pixels (no clipping through document/photo faces). A projected point can be inside frame but occluded. Inspect reflections, captions, debug HUD banners (must be absent in clean export), and UI. Missing observations mean unchecked.

## Challenge the checks

Use isolated fixtures for a stale hash, omitted word, one-frame caption, absent owner, interrupted blend, early reflection, sliding foot, delayed transient and missing UI layer. Record each expected rejection and observed result. Never corrupt approved material to demonstrate a defect. If a known failure passes, document the blind spot and require manual evidence.

## Close findings

Classify by viewer consequence using the severity definitions in SKILL.md. A small reflection can be a P0. An intentional hold can pass when the viewer is inspecting evidence. Include the smallest correction and owner. Retest the same interval plus neighboring transitions and dependent shots. Verify new file identity and replay the complete delivery. Never close a render defect on source changes alone.

[Worksheet](template.md) · [Example](example.md)
