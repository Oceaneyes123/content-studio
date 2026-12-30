# Pawverse

Automated editing, assisted Google Flow generation, and Facebook Reels packaging for the **Pawverse** Chihuahua & Rottweiler **Facebook Page**.

## Locked Defaults

- **Platform**: Facebook Page (`facebook-reels`)
- **Video backend**: Assisted Google Flow runner (uses Flow subscription credits)
- **Generation spec**: `Omni 1.2`, `360p`, `9:16`
- **Final output**: `1080x1920`, `30fps`, H.264 (`crf 18`), stereo AAC `48kHz`, `-14 LUFS`

Defaults live in [config.json](./config.json). Canonical dog & set references live in [bible/](./bible/).

## Two-clip production

Generate one 10-second 360x640 output per shot. Shot A covers the hook and escalation.
After downloading A the assisted runner decodes its last frame to episode-local
`start-frame.png` when preparing B. In Flow, attach that PNG as **Start frame** for B and confirm in
the terminal. Verify the visible dogs, accessories, props and their support. B covers the reaction
and punchline. If A changes, regenerate B too. Existing downloads are skipped.

New episodes request `720p Upscaled` for both downloads. Generate at 360p and
select the upscale only when downloading. Flow's Save frame and Animate controls
can also carry the final frame into B. The `flow720` edit preset checks for two
10-second 720x1280 files, stitches locally and uses FFmpeg Lanczos for 1080x1920.
Existing manifests keep their original settings. Real-ESRGAN is optional for legacy
360p pairs only.

Install the [Windows Vulkan package](https://github.com/xinntao/Real-ESRGAN/releases/tag/v0.2.5.0)
with its models in `%LOCALAPPDATA%\Pawverse\RealESRGAN` or set `REALESRGAN_EXE` to
the full executable path. Set `PAWVERSE_GPU_TEST=1` to include the GPU integration test.

## One-Command Episode Flow

```powershell
# 1. Scaffold a new episode (creates shots.json + clips/)
node channels/pawverse/compile.mjs productions/pawverse/002-sofa --init --idea "Chihuahua steals the whole sofa"

# 2. Fill continuity, both actions, audio and timed beats in shots.json

# 3. Run everything end-to-end (compile -> assisted Flow 360p -> edit -> cover + release.json)
node channels/pawverse/run.mjs productions/pawverse/002-sofa `
  --project-url "https://flow.google.com/project/<id>"

# Preview pipeline state without opening Chrome or rendering
node channels/pawverse/run.mjs productions/pawverse/002-sofa --dry-run

# Re-run local edit + package only (when clips/ or original.mp4 already exist)
node channels/pawverse/run.mjs productions/pawverse/002-sofa --skip-flow
```

## Individual Stages

```powershell
# Compile shots.json -> flow-queue.json + starter edit.json
node channels/pawverse/compile.mjs productions/pawverse/002-sofa

# Run assisted Flow queue (Omni 1.2, 360p, 9:16) against signed-in Chrome
node channels/pawverse/flow-runner.mjs productions/pawverse/002-sofa `
  --project-url "https://flow.google.com/project/<id>" --auto-edit

# Download one upscaled clip from a 360p generation by exact Flow title
node channels/pawverse/flow-runner.mjs productions/pawverse/002-sofa `
  --download-only --shot shot_01 --title "Exact Clip Title" `
  --project-url "https://flow.google.com/project/<id>"

# Auto-edit clips into 1080x1920 Reels master (final.mp4 + edit-report.json)
node channels/pawverse/edit.mjs productions/pawverse/002-sofa

# Extract cover.jpg + build release.json (Facebook Reels caption & hashtags)
node channels/pawverse/publish.mjs productions/pawverse/002-sofa --cover-at 5.2

# Dry-run or upload Reel as DRAFT / SCHEDULED via Meta Graph API
$env:PAWVERSE_FB_PAGE_ID = "<page-id>"
$env:PAWVERSE_FB_PAGE_TOKEN = "<page-access-token>"
node channels/pawverse/publish.mjs productions/pawverse/002-sofa --upload --dry-run
node channels/pawverse/publish.mjs productions/pawverse/002-sofa --upload --state DRAFT
```

Never commit `PAWVERSE_FB_PAGE_TOKEN`. `publish.mjs` reads credentials only from env vars and never writes them to `release.json` or `upload-report.json`. Meta Page tokens need `pages_manage_posts`, `pages_read_engagement`, and `pages_show_list`.

## Files

| File | Purpose |
| --- | --- |
| [config.json](./config.json) | Locked defaults (`facebook-reels`, `omni-1.2`, `360p`, `9:16`, `1080x1920 @ 30fps`, `-14 LUFS`, Reels safe zones) |
| [bible/bible.json](./bible/bible.json) | Character & set prompt bible + two 10-second shots (`chihuahua.png`, `rottweiler.png`, `duo-living-room.png`) |
| [compile.mjs](./compile.mjs) | `--init` episode scaffold + compiles `shots.json` → `flow-queue.json` & starter `edit.json` |
| [download.mjs](./download.mjs) | Downloads the queued resolution (`720p Upscaled` for new episodes), never overwrites existing files |
| [flow-runner.mjs](./flow-runner.mjs) | Resumable assisted Flow queue runner (`--dry-run`, `--download-only`, `--auto-edit`) |
| [edit.mjs](./edit.mjs) | FFmpeg auto-editor: Lanczos + adaptive CAS upscale, trim, zoom, captions, hook, ducked music, SFX, 2-pass `-14 LUFS` |
| [publish.mjs](./publish.mjs) | Facebook Reels validator, `cover.jpg` + `release.json` packager, and Meta Graph API 3-phase uploader |
| [run.mjs](./run.mjs) | One-command pipeline chaining compile → Flow → edit → package → optional draft upload |

## Auto-Editor Notes (`edit.mjs`)

Inside `productions/pawverse/<NNN-slug>/`, auto-discovers:
- **Video**: `clips/*.mp4` (natural order) or `original.mp4`
- **Music**: optional `music.*` (looped, faded out, sidechain-ducked; disable with `"music": false`)
- **Captions**: optional `captions.json` or `captions.srt` (`[chihuahua]`, `[rottweiler]`, `[narrator]` tags)

Adaptive Contrast Adaptive Sharpening (`cas`) on short side:
- `<= 480p` (Omni 1.2 `360x640`): `0.45`
- `<= 720p` (`720x1280`): `0.25`
- `>= 1080p`: `0`

## Tests

```powershell
node --test channels/pawverse/download.test.mjs channels/pawverse/edit.test.mjs channels/pawverse/pipeline.test.mjs channels/pawverse/release.test.mjs
```

## Continuity in shots.json

New scaffolds share one top-level `continuity` object. Write short, concrete sentences. The compiler repeats cast, props and geography in both prompts. It places the handoff at the end of A and the opening of B, and reveals the payoff only in B. Keep future surprises out of the shared descriptions.

```json
{
  "continuity": {
    "cast": "Chuwy is a tiny fawn Chihuahua with upright ears, white chest, red collar and gold bone tag. Rotty is a massive black-and-tan Rottweiler with tan brows, floppy ears, navy collar and round silver tag.",
    "props": "Two shallow golden waffle bowls with scalloped rims, one per dog. One steel dispenser with a black lever and a fixed drip tray. Keep both bowls the same shape, never cones.",
    "geography": "Bright mint and pink tiled dessert shop. Stay on the aisle side of the counter. Machine left, Chuwy center and Rotty to his right.",
    "handoff": "Chuwy looks up at the raised lever. His empty bowl rests on the tray. Rotty remains visible at right, hind feet planted, left forepaw under his full bowl and right forepaw bracing the rim.",
    "payoff": "Dripping Chuwy blinks beside his empty bowl on the dry counter. Rotty licks his intact swirl once and meets the lens. Both supporting paws and the whole bowl remain visible."
  }
}
```

`cast` supplies the episode's appearance in place of default wardrobe descriptions. Keep the shot's `characters` keys for reference selection. Use `set: null` for an original location and describe it in `geography`. A named set adds its description and image to A. Check for contradictions with the attached references.

Use each beat's `action` to move between states. For example, Chuwy parks the bowl on the tray, pulls with both paws, releases the lever and slides the bowl out of the splash path before looking up. For a collapsing cabinet, establish the dimensions, door count, hardware and legs in `props`. Show the joint opening, sides folding and top settling flat in a clear side view. Keep the dogs clear of the fall.

Compile before dry-running. Inspect both prompts in `flow-queue.json` or use `node channels/pawverse/flow-runner.mjs <episode-dir> --dry-run`. Missing continuity details, missing beats or TODO directions block compilation for the new format. Old files without `continuity` retain their original behavior. The compiler cannot judge the footage. Follow the [take review](../../.agents/skills/pawverse/SKILL.md#accept-or-retake) before accepting a download or running the editor.

## Timed camera controls

Flow generates the finished cuts and camera movement inside each 10-second clip.
Use four beats per clip by default. Reset the clock at zero for B. For example:

```json
{"start":5,"transition":"Cut on his glance","camera":"Over-the-shoulder insert, rack focus to the receipt","action":"The receipt slides out of the bag","sound":"Paper rustle, music stops"}
```

Each beat ends at the next start or the end of the clip. Keep intervals near 2–3 seconds.
Tailor every beat to the story, then compile and inspect both prompts in flow-queue.json.
Use A's final frame as B's opening before the first move. Review actual cuts in Flow.
Local stitching does not synthesize camera moves or guarantee generated cut timing.
Existing edit manifests are preserved. Check for old overlays or zooms before reuse.
