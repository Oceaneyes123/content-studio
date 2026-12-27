# Unwritten Stories silent review previews

From the Content Studio root, install the channel’s locked dependencies and serve the checkout over loopback.

```sh
npm ci --prefix channels/unwritten-stories
python3 -m http.server 8765 --bind 127.0.0.1
```

Open the episode’s `index.html` under `http://127.0.0.1:8765/productions/unwritten-stories/`. Use the Play button or the seek slider. Each shot covers one paragraph, using 165 words per minute from first frame to end. An existing approved script, final master and reviewed alignment take precedence when available.

The preview imports the channel's Room 404 cast, Three.js and camera lens conversion directly. It reuses the deterministic handheld camera from the existing Hotel Guest preview. Keep choreography, cast overrides and hero props in each episode.

## Episode previews

| Episode | Runtime at 165 WPM | Shots | Production notes |
|---|---:|---:|---|
| [06 · Watch His House](../06-watch-his-house-silent-draft/index.html) | 5:13 | 32 | [EP06](../06-watch-his-house-silent-draft/PRODUCTION.md) |
| [05 · My Replacement](../05-my-replacement-silent-draft/index.html) | 4:51 | 26 | [EP05](../05-my-replacement-silent-draft/PRODUCTION.md) |
| [12 · Daytime Tenant](../12-daytime-tenant-silent-draft/index.html) | 3:38 | 20 | [EP12](../12-daytime-tenant-silent-draft/PRODUCTION.md) |
| [09 · Doorbell Double](../09-doorbell-double-silent-draft/index.html) | 3:43 | 21 | [EP09](../09-doorbell-double-silent-draft/PRODUCTION.md) |
| [07 · The Empty Room](../07-empty-room-silent-draft/index.html) | 4:11 | 24 | [EP07](../07-empty-room-silent-draft/PRODUCTION.md) |

## HyperFrames player

With esbuild and the HyperFrames CLI available, prepare a disposable project outside the source checkout. The exact same scene modules and narration timing are bundled for the player.

```sh
ESBUILD_MODULE=/path/to/esbuild/lib/main.js node productions/unwritten-stories/_silent-preview/prepare-hyperframes.mjs productions/unwritten-stories/06-watch-his-house-silent-draft /path/to/new-preview-folder
hyperframes play /path/to/new-preview-folder --no-open
hyperframes check /path/to/new-preview-folder --no-craft
```

## Browser checks

```sh
PLAYWRIGHT_CORE=/path/to/playwright-core/index.mjs CHROMIUM_BIN=/path/to/chromium node productions/unwritten-stories/_silent-preview/verify.mjs http://127.0.0.1:8765/productions/unwritten-stories/06-watch-his-house-silent-draft/index.html /path/to/frame-samples
```

The runner verifies contiguous word-derived timing, browser controls, shot coverage, camera movement and pixel-identical reverse seeks. It saves a midpoint still per shot for visual review.
