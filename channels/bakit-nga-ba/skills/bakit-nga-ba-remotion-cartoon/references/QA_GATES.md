# Review the requested output

For each applicable check record pass, fail or unverified plus evidence. A command exit code only verifies that command. Fix failures and repeat the affected checks. Leave unperformed checks visible in the handoff.

| Step | Inspect | Pass condition |
|---|---|---|
| 1. Story | Opening three seconds and final answer | The viewer sees the question and a supported payoff. Follow the brief for runtime. |
| 2. Timing | Script, WAV, word alignment and board | Same narration version. Every shot adds information. No unintended gaps or overlapping scenes. |
| 3. Cast | audit/turnaround_sheet.jpg and a close-up | Characters are distinct, facial features visible and ink sharp. |
| 4. Sets | Wide, contact and close-up frames | Neutral whites, grounded props, clear silhouettes and stable textures. Check camera edges. |
| 5. Motion | audit/scene_audit.json and playback | Read warnings. Check gaze, hands, feet and camera clearance. Watch muted at phone size. Compare the last and first frames for loops. |
| 6. Sound | Listen to the complete mix | Clear narration, contacts in sync. Aim for −15 ± 0.5 LUFS and true peak at or below −1 dBTP. Investigate LRA below 3.5 LU. See [audio](AUDIO_DIRECTION.md). |
| 7. Export | Final file and report.md | Expected dimensions, duration, frame rate and audio track. Inspect unexpected black, white, frozen or popping frames. |
| 8. Playback | Entire exported MP4 with sound | No clipping, missing artwork, distracting jumps or sync drift. Record what remains for human review. |

## Review the opening

For the story check, watch 0–3 seconds muted at phone size. Describe the subject, the action already underway and the question it raises using only what the scene shows. If captions or narration supply the missing idea, restage the action and replay it.

Compare playback with this story's [opening notes](PREPRODUCTION_GUIDE.md#choose-the-opening). Check the intended reveal order and make sure the action is specific to this puzzle.

## Style review

The style command also runs inside check, review and render. It checks the composer, active cast and likely overlay sources. For genuinely character-free work, explain the dramatic purpose in episode.json under `castFreeReason`. Use this only when no characters appear. Warnings request visual judgment and do not block experiments.

In Studio, compare the opening, a contact, a wide shot, the explanation and the loop side by side within the current episode. Inspect moving poses at phone size. Look for consistent ink and expressions, believable weight, readable painted depth, motivated changes in light and a camera that follows the evidence. Check every flagged layer for hidden actors or replacement art. Correct visible style breaks before sharing. Structure checks cannot prove visual continuity. Record what was sampled and leave untested playback unverified.

During full playback, check each thought bubble. What imagined event could viewers mistake for reality without it? If none, use acting, a cutaway or a physical consequence. Flag repeated face-and-bubble shots and repeated substitutes such as floating question marks.

## Listen against picture

Solo the music for fatigue, repeated phrases and section resets. Solo effects for material, variation and contact within one frame. Play music and effects together without voice, then the full mix. Confirm every priority cue survives and Tagalog remains clear. Play the entire short three times consecutively on headphones and a mono phone speaker. Flag clicks, clipped tails, obvious restarts, pumping and harsh passages with device and timestamp. Compare against the sound board. Record missing listening checks as unverified.

## Required production review

Compare the muted preview at phone size with two successful productions. For every board row record timestamped approach, contact and result evidence or the equivalent reveal. Flag missing actions, lookalike sets, persistent presenter panels, repeated framing and unexplained holds. Resolve failures before approval. Empty prop or gaze checks mean no evidence. Camera regression tests exercise a reference plan. The scene audit samples the selected episode. At 12 seconds or longer it rejects a single near-identical view or absent camera movement. Review flagged shots in context. Matching mesh bounds and transforms are a clue to reused sets, not proof.

Run episode:review after preflight for independent entries. The motion report flags over 10% low-motion frames and stops delivery above 25% with shot metadata. These are screening thresholds. Inspect intentional holds and any spikes individually. Preserve meaningful stillness. Never approve based on movement alone.

## Two easy mistakes

- The hand audit uses a fixed error estimate. Check actual grip alignment at approach, contact and release. Aim for four pixels or less at authoring size. Do not report a measured distance without measuring it.
- Scene audit mesh counts are estimates. The target is below 80 per set. Use renderer telemetry for actual draw calls. [Benchmark](CAPABILITIES.md) counts include post-processing.

## Final file check

Run from the animation project. Replace sample-story with the real output folder. Requires Python, NumPy, Pillow, FFmpeg and ffprobe.

```sh
python scripts/short_qa.py out/sample-story/video.mp4 out/sample-story/qa out/sample-story/audit/shots.json
```

Open out/sample-story/qa/report.md and the sheets. Record any flagged frame and its time. Cuts may need manual review. If the check fails, follow [recovery](RECOVERY.md).

## Example handoff

“Preview rendered to out/sample-story/preview.mp4. The grip slips at 1.80 s. Camera tests passed. Listening and final export are pending.”
