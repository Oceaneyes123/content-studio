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
