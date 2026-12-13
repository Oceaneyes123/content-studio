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

Use room or shop. Choose discovery, reaction, demonstration, pursuit or comparison. The generator records the brief in episode.json and creates an independent episode.tsx with empty PLAN.ts and sets.ts. Empty plans are intentionally incomplete.

3. Follow the production requirements in SKILL.md. Save the [board](PREPRODUCTION_GUIDE.md), implement timed shots and cast in PLAN.ts, then build each location in sets.ts. Keep the independent registration. Set the real title and audio references. Do not add this entry to Root.tsx.

4. Verify both paths from the animation directory.

- ../../../productions/bakit-nga-ba/sample-story/timing.json contains duration_seconds from the final read.
- public/sample-story/narration.wav is the matching playback copy.

5. For Studio-only work run `npm run episode:style -- sample-story`, typecheck the independent entry and open `npx remotion studio src/videos/sample-story/episode.tsx`. Complete the [style review](QA_GATES.md#style-review) and share the live composition URL. Stop here when asked for no render. The full check below generates audit imagery.

For an export run preflight.

```sh
npm run episode:check -- sample-story
```

Success means exit code zero and fresh out/sample-story/audit/turnaround_sheet.jpg and fresh audit/scene_audit.json and audit/shots.json. The command generates approved-timing.json. Never edit it by hand. A printed digest alone does not mean preflight passed.

6. Render a review copy directly from the independent entry.

```sh
npm run episode:review -- sample-story
```

This repeats preflight and replaces out/sample-story/preview.mp4. Preserve earlier versions when needed. Inspect preview-qa/report.md. A review digest records technical checks only. Review [QA gates](QA_GATES.md). For a preview request, deliver the preview here.

7. For final export, check episode.json for approved set to true and inputDigest matching the reviewed check. Only record actual authorization. If approval is absent, send the preview and identify what needs review. The digest covers episode-local TS, JS and JSON source files except the manifest and generated duration, timing and narration WAV. Recheck changes to imported art, sound and engine files separately.

```sh
npm run episode:render -- sample-story
```

Verify out/sample-story/video.mp4 with the [final checks](QA_GATES.md). On any failed command use [recovery](RECOVERY.md).
