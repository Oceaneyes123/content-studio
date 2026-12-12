# New independent episode

Example slug is sample-story. Replace it everywhere with the real lowercase episode slug. Start at the repository root.

1. Enter the animation project once.

```sh
cd channels/bakit-nga-ba/animation
```

Use Node and npm. If dependencies are absent, run `npm ci`. Check FFmpeg, ffprobe and Chromium availability. If src/videos/sample-story already exists, switch to [existing episode](EXISTING_EPISODE.md).

2. Create the starter once.

```sh
npm run episode:new -- sample-story room discovery
```

Use room or shop. Choose discovery, reaction, demonstration, pursuit or comparison. The generator creates episode.tsx and episode.json in src/videos/sample-story. The sample host and single shot are placeholders.

3. Replace the sample in episode.tsx with the [board](PREPRODUCTION_GUIDE.md), cast, sets and timed shots. Keep the independent registration. Set the real title and audio references. Do not add this entry to Root.tsx.

4. Verify both paths from the animation directory.

- ../../../productions/bakit-nga-ba/sample-story/timing.json contains duration_seconds from the final read.
- public/sample-story/narration.wav is the matching playback copy.

5. Run preflight.

```sh
npm run episode:check -- sample-story
```

Success means exit code zero and fresh out/sample-story/audit/turnaround_sheet.jpg and scene_audit.json. The command generates approved-timing.json. Never edit it by hand. A printed digest alone does not mean preflight passed.

6. Render a review copy directly from the independent entry.

```sh
npx remotion render src/videos/sample-story/episode.tsx sample-story out/sample-story/preview.mp4 --scale=0.5
```

Review [QA gates](QA_GATES.md). For a preview request, deliver the preview here.

7. For final export, check episode.json for approved set to true and inputDigest matching the reviewed check. Only record actual authorization. If approval is absent, send the preview and identify what needs review. The digest covers episode.tsx, timing and WAV. Recheck changes to imported art, sound and engine files separately.

```sh
npm run episode:render -- sample-story
```

Verify out/sample-story/video.mp4 with the [final checks](QA_GATES.md). On any failed command use [recovery](RECOVERY.md).
