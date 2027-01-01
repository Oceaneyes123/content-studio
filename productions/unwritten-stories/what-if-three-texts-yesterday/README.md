# What If You Could Send 3 Texts to Yesterday?

Unwritten Stories · 16:9 urban-clay-diorama · four payoff/re-hook cycles. Full silent **playable source draft**: 1,082 words, 167 sentence/message shots, 393.45 seconds (6:33) estimated at 165 WPM. This is a draft, not an approved final script, animatic, voice track, or export.

## Files
- [SCRIPT.md](SCRIPT.md) spoken narration only.
- [WRITING.md](WRITING.md) rule ledger and story structure.
- [PRODUCTION.md](PRODUCTION.md) spatial bible, cast, continuity, assets and QA.
- [BOARD.md](BOARD.md), [board.json](board.json) readable/structured shot list.
- [board-source.txt](board-source.txt), [make-board.py](make-board.py) editable source and deterministic board generation.
- [scene.js](scene.js) engine-agnostic createScene/renderAt; uses shared urban-clay FK cast/materials/graphics and episode-specific 3D sets.
- [index.html](index.html), [player.js](player.js) local browser playback / seeking; optional provisional captions, off by default.
- [verify.mjs](verify.mjs) no-dependency static verification plus optional browser QA.

## Play
At the repository root (Node 24):

```sh
npm ci --prefix channels/unwritten-stories
python3 -m http.server 8767 --bind 127.0.0.1
```

Open `http://127.0.0.1:8767/productions/unwritten-stories/what-if-three-texts-yesterday/`. Use Play, seek, optional captions. No network-external assets or paid TTS, sound, render, upload or publish.

## Retime tomorrow
Preserve the selected script and use explicitly approved voice references, then align the exact WAV via the channel alignment workflow. Review timing words/flags; map each board row's half-open word range to the reviewed timestamps and save a revised board. Keep seconds contiguous, include actual silence/tail, update cycle ends/duration and player where necessary. The scene evaluates each shot from absolute seconds, derives normalized progress inside the authored shot, and remains seek-safe. Check actual pacing of very short sentences; keep their word ranges contiguous and preserve intent, not artificial timing. Re-run board/animation checks and review clips at normal speed after realignment.

```sh
node productions/unwritten-stories/what-if-three-texts-yesterday/verify.mjs
# Optional local browser checks; choose installed paths:
PLAYWRIGHT_CORE=/path/to/playwright-core/index.mjs CHROMIUM_BIN=/path/to/chromium node productions/unwritten-stories/what-if-three-texts-yesterday/verify.mjs --browser
```

**2027-01-02 draft verification:** static coverage/economy passed (1,082 words, 167 shots), Chromium evaluated all 167 shot states, confirmed 26 intentionally locked evidence shots and movement on every other shot, rendered 29 sampled frames, passed reverse-seek exact pixel parity and playback controls with no page errors. Visual samples confirmed physical message labels, bank amounts, red case, injury bandage and bicycle staging.

No voiceover, final alignment, actual physical-device viewing, frame-by-frame contact audit, encoded mix or distribution validation has occurred. Browser state QA and sampled scene frames are not a substitute for creative review.
