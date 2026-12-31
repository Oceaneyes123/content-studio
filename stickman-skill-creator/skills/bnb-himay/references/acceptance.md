# Acceptance

Run the linter and contract test from the repository root.

    skill=stickman-skill-creator/skills/bnb-himay
    python stickman-skill-creator/scripts/validate_skill.py "$skill"
    HIMAY_THREE=/absolute/path/to/three/build/three.module.js node "$skill/tests/contract.mjs"

Omit `HIMAY_THREE` when the workshop runtime already exists. For clean review, copy the workshop into a disposable directory that mirrors the repository layout. Install Three.js 0.180.0 outside that copy and symlink its `node_modules` at `channels/unwritten-stories/node_modules` **inside the disposable copy**. With Playwright Chromium and FFmpeg installed, run the original hosts there.

    python stickman-skill-creator/scripts/run_evals.py "$skill"
    python "$skill/tests/browser_review.py" --out /tmp/himay-browser-review
    python stickman-skill-creator/scripts/render_preview.py \
      --scene "$skill/examples/mani.js" --out /tmp/himay-mani-preview \
      --width 360 --height 640 --times 0.25,2.9,4.8,8.4 --presets shot
    python stickman-skill-creator/scripts/render_video.py \
      --scene "$skill/examples/fan.js" --out /tmp/himay-fan.mp4 \
      --width 270 --height 480 --fps 30 --duration 7 --no-audio

Contract checks compare full scene transforms and visibility at repeated 0 s and 4 s seeks. At every 30 fps sample the test compares forward and reverse metadata and camera matrices. Forward samples also verify resource membership, fixed arm lengths, grounded soles, grip-marker proximity and wrapper orientation, projected payoff bounds, cabinet and receiver clearance with world-space bounding boxes, peanut crossing and scale arithmetic, and projected fan framing. Checkout also samples at 120 Hz at both phone sizes. The wrapper and display stay within the 84% right evidence boundary during the comparison, and the basket wires stay clear throughout transfer and landing. These clearance tests use conservative world-space bounds. The fan seam check compares cloth position and velocity. The alternate checkout camera verifies the landed pack and bag clearance.

The workshop eval checks Chromium console errors and nonblank frames. The browser review checks exact repeat-seek pixels at its sampled times, local-only asset requests, and sample maxima for draw calls. The reported clearance applies to the checked volumes, and phone sizes refer to simulated viewports.

Inspect the first half-second, each proof beat, and the ending. Review motion at both phone sizes and a grayscale still. Check depth under a camera change, silhouette, legible hands and props, visible evidence, a locked comparison, and no unexplained jumps. Capture screenshots and timestamps. Treat an incorrect explanation, broken contact, or order-dependent playback as a blocking issue.

With independent Filipino-speaking reviewers, play each clip once, muted, and ask *Ano ang napansin mong kakaiba? Bakit nangyari iyon? Ano ang nagbago sa dulo?* A prototype target is four accurate explanations out of five first-time viewers per clip. Record audience and reviewer counts separately.
