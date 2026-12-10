# Mandatory 8-Gate Quality Assurance Protocol

1. **Gate 1 — Script Visualizability:** Concrete actions/objects, curiosity hook in `0–3 s`, `125–145` words.
2. **Gate 2 — Plan Linter (`node scripts/validate_plan.mjs`):** `>=4` shot archetypes, `>=1` `macroInsert`, `0` crossfades, mean shot `<=5.8 s`, `<=4` motivated kicks/min.
3. **Gate 3 — Character Turnaround Sheet & Close-Up Crispness (`scene_audit.mjs`):** Run `node scripts/scene_audit.mjs <CompId> out/<slug>/audit` and inspect `turnaround_sheet.jpg` via `read_file`: distinct cast silhouettes, rear-facing spectators facing focal target, `tier=3` (`1800x3000`) sharp ink in close-ups.
4. **Gate 4 — Environment, Draw Calls & Lighting (`scene_audit.mjs` + stills):** `<= 80` meshes per `StageSet`, 3-plane depth (`FG/MG/BG`), swaying `WIND` props, practical `PointLight` pools warming nearby cards, zero `#000000` shadow blobs.
5. **Gate 5 — Blocking, Occlusion, PropSocket & Motion Review (`scene_audit.mjs` + animatic):** `0` raycast face occlusions, `<= 4 px` `PropSocket` hand-to-prop lock, `30°/30%` cut continuity, and review playback for clean relocations, authored footwork if present, and clean cuts/whip-pans.
6. **Gate 6 — Dynamic Audio & Sync:** `-15.0 ± 0.5 LUFS`, `Peak <= -1.0 dBTP`, `LRA >= 3.5 LU`, `>=1` musical dropout, frame-synced `events.json` foley.
7. **Gate 7 — `short_qa.py` Telemetry:** Zero black/unplanned-white/dead-freeze spans, healthy stillness-vs-action contrast (`15–55%` settled frames + dynamic whip/action peaks).
8. **Gate 8 — Final Director Playback Sign-Off:** End-to-end watch of master `.mp4` + contact sheets.
