# Mandatory 8-Gate Quality Assurance Protocol

1. **Gate 1 — Script Visualizability:** Concrete actions/objects, curiosity hook in `0–3 s`, `125–145` words.
2. **Gate 2 — Plan Linter (`node scripts/validate_plan.mjs`):** `>=4` shot archetypes, `>=1` `macroInsert`, `0` crossfades, mean shot `<=5.8 s`, `<=4` motivated kicks/min.
3. **Gate 3 — Character Turnaround Sheet & Close-Up Crispness (`scene_audit.mjs`):** Run `node scripts/scene_audit.mjs <CompId> out/<slug>/audit` and inspect `turnaround_sheet.jpg` via `read_file`: distinct cast silhouettes, rear-facing spectators facing focal target, `tier=3` (`1800x3000`) sharp ink in close-ups.
4. **Gate 4 — Environment, Draw Calls & Lighting (`scene_audit.mjs` + stills):** `<= 80` meshes per `StageSet`, 3-plane depth (`FG/MG/BG`), swaying `WIND` props, practical `PointLight` pools warming nearby cards, zero `#000000` shadow blobs.
5. **Gate 5 — Blocking, Occlusion, PropSocket & Motion Review (`scene_audit.mjs` + animatic):** `0` raycast face occlusions, `<= 4 px` `PropSocket` hand-to-prop lock, `30°/30%` cut continuity, and review playback for clean relocations and authored footwork where needed.
   - Watch each [sequence](CAMERA_CHOREOGRAPHY.md) at normal speed at phone size, first muted and then with narration. Verify the trigger, contact, consequence and reaction remain legible in order. Check arrival against the approved cue.
   - Scrub turns and transitions for blocked faces, exposed card edges, focus slips, clipping, reversed travel and jumps in subject scale or speed. Check caption clearance and the last visible frame against the opening for loops.
   - Flag repeated automatic drift, unmotivated roll or whips, and pushes that crop evidence. Record the timestamp and correction for each failure.
6. **Gate 6 - Audio**. Follow [listening checks](AUDIO_DIRECTION.md). Aim for -15 +/- 0.5 LUFS and true peak <= -1 dBTP. Investigate LRA below 3.5 LU. Confirm contact sync, dialogue clarity, music and key effects by ear. Record any checks that remain pending.
7. **Gate 7 — `short_qa.py` Telemetry:** Zero black/unplanned-white/dead-freeze spans, review motion contrast in playback. Distinguish a settled camera with active subjects from a frozen frame.
8. **Gate 8 — Final Director Playback Sign-Off:** End-to-end watch of master `.mp4` + contact sheets.

## Environment review
Compare matching before/after frames at 1080×1920 and phone scale. Check a wide, a close-up and the full camera move for texture crawl, stretched grain, floating feet, clipping, exposed set edges and foreground obstructions. Confirm neutral whites, legible silhouettes and culturally appropriate props. Seek to the same frame twice to check repeatability. Record draw calls (target below 80 per set), peak memory and render time against baseline. Flag unmeasured items.

Check camera continuity on the last visible frame and frame zero. Inspect the audit for projected subject margins, geometry collisions and repeated moves. Seek backward to verify frame determinism.
