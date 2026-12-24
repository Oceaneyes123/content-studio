---
name: pawverse
description: Pitch, write, produce, resume or review Pawverse Facebook Reels starring the Chihuahua and Rottweiler in everyday human sitcoms. Use for Pawverse storylines, Google Flow clip continuity, 720p downloads, local stitching and final video delivery.
---

# Pawverse

Start at the requested stage. For ideas or scripts, use the [comedy guide](../../../skills/scriptwriting/comedy/pawverse.md) and stop at the requested deliverable. For a full episode, follow that guide through the selected premise, then continue below. A request for a finished video ends with a local playable Reel. Draft uploads, scheduling and publishing require separate explicit instructions.

## Prepare the episode

Run commands from the Content Studio root. Check [channel instructions](../../../channels/pawverse/README.md), [configuration](../../../channels/pawverse/config.json), [cast and sets](../../../channels/pawverse/bible/bible.json) and existing folders under `productions/pawverse/`. Use the requested number or next unused number. Resume a matching folder instead of initializing over it. Keep rejected takes outside `clips/` and preserve approved media.

For a new episode replace the example number, slug and title.

```powershell
$ep = 'productions/pawverse/NNN-story-slug'
node channels/pawverse/compile.mjs $ep --init --idea "Episode title"
```

### Direct eight beats across two generations

Use the [story rhythm](../../../skills/scriptwriting/comedy/pawverse.md) for pitches and production. Plan a meaningful visual change every 2–3 seconds where possible. Before generating, map time, visible action, framing, transition, audio cue and what the viewer learns. A longer silent stare is fine if cutting would bury the punchline. Vary the pattern from the previous episode.

Fill both actions and audio cues in `shots.json`. Replace every generic beat with this episode's specific acting and sound. The shot action summarizes the clip. Its four beats use seconds relative to that clip, starting at zero. See the [camera controls](../../../channels/pawverse/README.md#timed-camera-controls).

- Direct Flow through each beat's `camera`. Use real parallax, a low angle for a tiny bossy spouse, high angle for guilt, over-the-shoulder for confrontation, POV for discovery, tracking for a retreat, or rack focus from a face to incriminating evidence. Use a wide shot to establish geography. Leave headroom and space around paws. Reserve genuine perspective changes for Flow.
- Choose a motivated transition. Hard cut to a reaction, smash cut from a boast to the evidence, match a shape or cut on a gesture across the join. For a wipe, specify the object crossing the lens and what it reveals. Avoid obscuring the saved frame. A whip pan can redirect attention between spouses. A sudden snap zoom can underline a lie. Save a quiet close-up for the final look to camera.
- Put the entire edit in Flow. For each beat, specify the exact cut or movement in `transition`, the resulting composition in `camera`, the visible change in `action` and synchronized audio in `sound`. Use every timed instruction in the actual generation prompt. Generate one finished multi-shot sequence per 10-second request. Never create these cuts, zooms or transitions locally.
- Plan synchronized Foley, speech and pauses. Lead into a reveal with its sound, duck music under dialogue, drop it before the punchline and leave room for the response. Write precise cue timing into the generation prompt. Align the ending pose or sound with the opening when a loop fits.

Use the same identifiers, two 10-second shots and `downloadResolution` of `720p Upscaled`. Open with visual evidence of the joke. Leave local overlays off by default. Record each exact Flow title in `flowTitle` once known.

```powershell
node channels/pawverse/compile.mjs $ep
node channels/pawverse/run.mjs $ep --dry-run
```

Read the actual prompts in `flow-queue.json` and the clip order, hook, captions and `flow720` engine in `edit.json`. Resolve placeholders or conflicting directions before generation. Compilation refreshes the queue but preserves an existing edit. Update the timed beats in shots.json and recompile before generation. Check for stale local effects when resuming an earlier edit. Preserve legacy settings on older productions unless asked to migrate them. A dry run can report readiness for an empty clips folder.

## Generate in Google Flow

Use the signed-in Pawverse project and verify its cast. The runner is assisted. Use the available browser controls directly or run the following with a verified project URL and authenticated runner session. Use one route per shot to avoid duplicate submissions.

```powershell
node channels/pawverse/flow-runner.mjs $ep --project-url $projectUrl
```

1. Check existing local files and Flow jobs before spending credits. Set Omni Flash 1.2, portrait 9:16, **360p generation**, 10 seconds, one output. Verify the displayed cost and respect any budget. Report estimates separately from measured charges.
2. **Clip A** uses Ingredients. Match both dogs to the channel references. Use a set reference only when it fits the story. Review the action, audio, anatomy, prop position and ending pose before generating B.
3. **Clip B** uses Frames. Seek to the last displayed frame of accepted A (00:09:23 for 240 frames at 24 fps). Choose Save frame, then Animate on that saved image. Alternatively attach the runner's `start-frame.png` as Start. Confirm the thumbnail visually matches A and leave End empty. Never confirm an unseen attachment.
4. Keep the compiler's continuity instructions. Describe the actual dogs, left/right positions, coat, exact wardrobe colors and patterns, props and room seen in A. Match A exactly on B’s first frame, then allow only storyboarded camera moves, cuts and changes such as TV light. Maintain screen direction through each cut. Avoid stock references and conflicting time-of-day cues in B. Verify the opening, action and ending before accepting.
5. For each accepted clip choose **Download → 720p Upscaled**. Wait for completion and match the exact title to the download. If working directly, copy into `clips/shot_01.mp4` and `clips/shot_02.mp4` in story order. Probe both. Each must be 720×1280 and 10 seconds. For a missing file retry the download from the existing generation before considering a new take.
6. Check the generated edit before accepting each clip. If Flow misses an essential transition, simplify that prompt within the credit budget. For a broken gag or changed character, identify the cause and revise only the affected shot. Preserve good takes. If A changes, check B against the new endpoint. Stop repeated failures and report the issue before spending more. Do not buy credits.

## Stitch and deliver

```powershell
Get-ChildItem "$ep/clips" -Filter *.mp4 | ForEach-Object {
  ffprobe -v error -show_entries stream=codec_name,width,height,duration,nb_frames -of csv $_.FullName
}
node channels/pawverse/run.mjs $ep --skip-flow
ffprobe -v error -show_entries stream=codec_name,width,height,duration,r_frame_rate,nb_frames -of csv "$ep/final.mp4"
ffmpeg -v error -xerror -i "$ep/final.mp4" -f null -
```

The editor stitches locally and resizes with FFmpeg Lanczos. Expect 20 seconds, 1080×1920, 30 fps, 600 frames, H.264 and stereo AAC. Real-ESRGAN is a legacy option. Check `edit-report.json`, `cover.jpg` and `release.json` against the final cut. Choose a readable cover with `--cover-at` in seconds. Repackage after any changes.

Compare actual footage against the planned beats. Verify the downloaded originals already contain the intended cuts and moves. Report missed beats honestly. Keep local processing to joining, sizing, audio normalization and packaging. Check that the first two seconds show the problem, the reveal is visible, transitions have a purpose and the last reaction has time to land. Review at phone size, especially the frames bracketing 10 seconds. Check wardrobe, faces, remote or other props, action direction, text placement and the reaction hold. Watch muted for story clarity, then listen for dialogue, sound cues, abrupt cuts and masking. Distinguish sampled review from full playback. Fix and recheck any blocking defect.

Show the actual `final.mp4` inline with an absolute local link. Briefly report verified duration, resolution, generation count including retakes, known credit use and any remaining issue. If blocked, identify the missing stage and preserve the work for resumption.
