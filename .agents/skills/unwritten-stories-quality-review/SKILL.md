---
name: unwritten-stories-quality-review
description: Audit Unwritten Stories exports for storytelling, choreography, continuity, synchronization and delivery. Review YouTube analytics, packaging and retention to guide the next episode.
---

# Unwritten Stories — quality review

## Standalone workflow

Use the rubric below without the channel tools or worksheet. Identify the exact export, duration, frame rate and approved inputs. Log each finding as timestamp, shot, expected behavior, observed evidence, severity, correction and retest result. Extract frames around contacts, cuts and reveals. Compare the same timestamps after correction. For camera and foot measurements use actual evaluated transforms when available. Label unmeasured values unverified. Inspect captions on a phone, listen to the mix in stereo and mono and watch continuously before release approval. If given only a board or selected frames, limit conclusions to those materials.

For `urban-clay-diorama` characters, compare against the approved in-engine clay cast (soft-matte vinyl/clay PBR, zero black ink outlines, glossy catchlight oval eyes, FK joint integrity, grounded contact shadows). Check facial expression resets, clothing, feet and 4-fingered clay hands at contacts, including reverse seeks.

Compare the actual export with the approved board. Run shared tests and HyperFrames check. Record dependency versions, timing hashes, exact render and missing checks. Test forward, backward and random seeks. Inspect every shot, adjacent cut frames, before/contact/after frames, and mandatory **24fps burst strips (`0.5–1.0s` windows)** covering walk starts/stops, turns, seated transitions, and prop contacts (never rely on single shot-midpoint stills `u = 0.5` alone). Project critical targets and test declared bounds, hand distances, planted feet and ownership. Review intersections visually even when proxies pass. Inspect rendered contact sheets by eye for hero prop readability, device/UI occlusion, character headroom, caption clearance, and walk-path obstacle clearance; treat passing automated scripts as necessary but not sufficient.

Watch motion at normal speed and suspicious passages slowly. Check phone and desktop readability, reveal order, shadows, captions and final tail. Follow sound-design listening checks. Watch uninterrupted before approval. Keep sampled checks separate from full playback.

Explicit rejection gates:
- **P0 (release blocker):** Broken delivery, missing speech, major continuity or spoiled twists; any debug HUD / draft banner / shot-counter overlay visible in clean export; WPM-estimated timing (`timing.estimated.json`) used in release export instead of hashed WAV alignment (`timing.json` + `timing.srt`).
- **P1 (release blocker):** Clipping, floating props, masked cues and confusing geography; caption bounding box intersecting hero prop text or actor face; finger or palm geometry clipping through document/photo face; readable prop text rotated `> 35°` from viewer horizontal; planted foot world-space slip `> 1.0 cm/frame` across 24fps walk windows; non-zero camera drift during `LOCKED_EVIDENCE` shots.
- **P2 (elevate to P1 if `> 30%`):** Flat tabletop paper + digital UI inserts exceeding `20%` of total runtime; repetition and lighting polish.
- **P3:** Optional detail.

Block approval on open P0/P1 or unperformed required reviews. Retest each correction with paired evidence.

For optional examples, see the [working reference](../../../channels/unwritten-stories/skills/unwritten-stories-quality-review/reference.md) and [channel workflow](../../../channels/unwritten-stories/README.md).

Review the first 15 seconds at normal speed before consulting the solution when possible. Record the question raised and the evidence a viewer could actually see or hear. Compare the title, thumbnail and opening with the delivered resolution. Flag an inaccurate location, misleading identity or unsupported outcome with the precise source and timestamp. If packaging is pending, mark that comparison unchecked.

Trace decisive clues in playback order. Record the first fair opportunity to infer the answer, any accidental spoiler and the action that proves it. Check whether an ordinary phone call, schedule conflict or unearned coincidence defeats the explanation. Separate story defects from visibility, pacing and audio defects. Label a reviewer who already knows the answer. Never present that read as a blind audience test.

For a long-form opening review, continue the first 15-second test through 0:30. Record when the promised contradiction becomes clear, what changes next and any stretch that only repeats the premise. Compare phone-size playback with the actual title and thumbnail when available. Timing targets guide edits and do not determine export approval.

## YouTube performance review

For analytics alone, use the available reports and identify missing evidence. Full export checks apply when reviewing a production for delivery. Link every published YouTube `videoId` to its `Production` (`YouTubeProductionLink`) and confirm its `EpisodeSceneMap` in `dashboard/` so retention curves map directly to shot IDs. For a weekly plan, compare each upload at 24 hours, 48 hours and seven days after publication, including dates beyond the planning week. Record elapsed time, reporting cutoff, sample size and live packaging. Mark delayed data unavailable. Separate introductions, Shorts and compilations from standalone stories.

- Record YouTube Studio **Impressions**, **CTR by traffic source** (Browse vs. Suggested), **`0:15` retention**, and **`0:30` retention** at `24h`, `48h`, and `7d` alongside dashboard CSV exports before approving the next batch's packaging hypothesis. Low views alone cannot distinguish limited exposure from weak clicks. With enough comparable exposure and weaker CTR, test one packaging change while holding the other element fixed. Record the change time.
- Compare average duration and percentage viewed alongside the actual `0:15` and `0:30` retention samples. Never substitute an average or another video's curve for missing retention. Map early losses to the promised event and later dips to the exact shot and spoken line when possible.
- If evidence is sparse, report uncertainty and choose a reversible experiment. Treat numerical goals as provisional. Keep public outlier scores separate from private channel metrics. For downloadable reports, use the project reports/ folder.

## Production handoff

Deliver a timestamped report tied to the exact export. Block release for open P0/P1 issues or missing required evidence. Track creative approval separately.

For optional details, see the [worksheet](../../../channels/unwritten-stories/skills/unwritten-stories-quality-review/template.md), [worked example](../../../channels/unwritten-stories/skills/unwritten-stories-quality-review/example.md) and [handoff rules](../../../channels/unwritten-stories/skills/unwritten-stories-quality-review/handoffs.md).
