# What If You Could Sell Your Memories for CASH?

Silent, playable urban-clay draft for Unwritten Stories. Script and storyboard are the source for provisional narration timing; no recorded narration or final video is included.

- [SCRIPT.md](SCRIPT.md): 1,045 spoken words.
- [WRITING.md](WRITING.md): four 1–2 minute payoff/rehook cycles.
- [PRODUCTION.md](PRODUCTION.md): spatial bible, cast, assets and rule continuity.
- [BOARD.md](BOARD.md) / [board.json](board.json): 188 distinct sentence-level shots, half-open word ranges, camera, blocking and ledger.
- [worlds.js](worlds.js) / [animation.js](animation.js): actual clay characters, scene geometry, animated blocking, material, camera and embedded prop graphics.
- [index.html](index.html): silent player (play/pause, seek, optional text). Time is deterministic and seekable.

From the repository root:

```sh
npm ci --prefix channels/unwritten-stories
node productions/unwritten-stories/what-if-sell-your-memories/verify-board.mjs
python3 -m http.server 8766
```

Open http://localhost:8766/productions/unwritten-stories/what-if-sell-your-memories/index.html . Add `?quality=test` for lightweight preview. The default 1920×1080 view is still a live player, not a rendered video. The shared urban-clay-diorama skill is reused rather than duplicated.

**Timing:** 165 WPM; 6:20 total. Short sentences share the same physical action across separate shot IDs. Before final production, align to the actual voiceover and adjust shot boundaries. No SRT, WAV, MP4, or audience-performance claims.

Optional browser QA: install dashboard dependencies and its Playwright Chromium, then run `node productions/unwritten-stories/what-if-sell-your-memories/verify-preview.cjs` from the root. Set `CHROMIUM_PATH` to an installed compatible Chromium binary if necessary; `SCREENSHOT_DIR` optionally saves 32 representative stills outside the production folder. This checks all 188 shot IDs and camera positions, reverse-seek pixel parity, and playback controls, not the creative quality of every frame.
