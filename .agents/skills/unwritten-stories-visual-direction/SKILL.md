---
name: unwritten-stories-visual-direction
description: Design stylized 3D art, camera language, lighting, captions and graphics.
---

# Unwritten Stories — visual direction

## Standalone workflow

Treat library names, worksheets and examples as optional. Rebuild a clay miniature from bevelled solid forms, matte rough surfaces, glossy eyes with a single readable catchlight, sculpted noses and articulated four-finger hands. Distinguish cast through silhouettes before color. Stage a foreground edge, middle action and quiet background. Use motivated key light, soft bounce and contact shadows. Deliver a scale lineup, set plan, palette and matching wide, action and clue frames. At phone size check where the eye lands first, whether evidence is readable at its intended reveal and whether faces separate from the background.

Use the [urban-clay-diorama](../../../stickman-skill-creator/skills/urban-clay-diorama/SKILL.md) 3D style engine (`stickman-skill-creator/skills/urban-clay-diorama/lib/`) by default, adapted to **16:9 widescreen (`1920x1080`)** for long-form YouTube. Render actual preset variations for the proposed clay cast (`createUrbanClayCharacter`) and check their scale alongside the diorama set (`createUrbanClayEnvironment`). Keep new characters distinct from previous episode roles through hair, wardrobe palette, props, and proportions.

Approve silhouettes, turnarounds, materials and reference frames at phone size. Follow `urban-clay-diorama` surface language: clean Cycles-like soft-matte vinyl/clay PBR (`MeshStandardMaterial`, `PCFSoftShadowMap`, ACES Filmic tone mapping, warm hemisphere bounce, soft directional key, gentle rim light) with **zero black ink outlines** (`BackSide` hulls are strictly omitted). Maintain at least a **2-stop key-to-fill contrast ratio** and grounded contact shadows/AO rather than flat ambient fills. Spend detail on tactile miniature props, surface textures, wear, and light spill. Link changing sources to nearby surfaces. Motivate dust, reflections, fans and rain. Compare clean versus graded exposure, bloom, grain, vignette, focus, supported motion blur and surveillance treatment.

Require characters seen on `50mm+` lenses or thumbnails to satisfy `urban-clay-diorama` facial construction: rounded egg heads, short visible necks, soft side ears, sculpted rounded-wedge noses, tall glossy dark oval eyes (`#1B1C22`, roughness `0.12`) with crisp unlit white catchlight dots (`#FFFFFF`), floating curved brows, sculpted 4-fingered clay hands, and deterministic expression presets (`lib/expressions.js`). Default compositions to **clean 16:9 cinema output**—forbid burned-in series headers, `POLISHED DRAFT` / `ACTING DRAFT` banners, and `S001 · 170 WPM` badges in default episode previews and exports. Enable debug overlays strictly via an opt-in query parameter (`?hud=1`).

Use 36 mm horizontal gate with verticalFov. Try 18–24 mm geography, 28–35 environment, 40–50 dialogue, 65–85 isolation, 90–105 objects. Check axis, lead room, foreground, wall clearance and final settling. Lock evidence shots. Truck with movement, pedestal for vertical information, pan or tilt along attention, dolly toward recognition or away for isolation. Reserve orbit, whip, handheld and compensated dolly zoom for subjective disruption. Bind focus distance to a depth pass for rack focus.

Prefer physical screens and tactile diorama props; use `createHudCard` and `createHoloRing` (`urban-clay-diorama/lib/graphics.js`) selectively when visualizing countable rule-economy numbers, timers, prices, or status bars. Use maps, evidence, comparisons and time inserts only to clarify. Default to cinematic phrase captions aligned to Visual Identity v1 (`~64–73px` Arial bold at `1920x1080`, parchment `#FFF3DC` on near-opaque ink bed `#08141F`, max two short lines, `9%` bottom baseline measured to the bed). Use emphasis for selective stress, kinetic for promos or clean for external subtitles. Preserve approved words, punctuation and pauses. Split before protected words, avoid flashes, faces, clues and end cards. **Forbid caption beds from overlapping hero prop lettering or actor faces**—shift the caption card to the upper safe zone for that cue or frame the prop `15%` higher. Export SRT even with burned captions. Design hero props and on-screen UI to read as real physical or digital objects rather than primitive placeholders: maps need layered terrain/contours, water, road hierarchy, spline-aligned routes, and app chrome; clocks need bezels, legible dials, and accurately angled hands; devices and chat interfaces need rounded housings, status/nav chrome, natural message bubbles or waveforms, and framing that keeps captions clear of key UI text.

For optional examples, see the [working reference](../../../channels/unwritten-stories/skills/unwritten-stories-visual-direction/reference.md) and [channel workflow](../../../channels/unwritten-stories/README.md).

For a thumbnail, require **at least one front or three-quarter expressive face paired with one unmistakable anomaly**—reject rear-head or faceless doorway crops. Try the image without copy first. If needed, add two to four words that change the viewer’s interpretation. Match the actual cast, set and evidence. Test at `320 × 180` against **both dark and light YouTube mobile backgrounds** with the bottom-right duration area covered. Check the approved title and each variant for false implications or spoilers. When testing titles alone, hold the thumbnail constant. For a concept request, describe the test and mark it pending until an image exists.

For a story clue, plan matching baseline and payoff views. Draw the witness’s actual sightline and the audience’s view separately. Check what distance, glass, reflections, light and occlusion permit. Make the change legible without drawing attention to the solution too soon.

Check the first payment, clue or other hero prop at 320 × 180 in the opening before extending the look. Build readable surface detail, thickness, grip and release into close shots. Stage rooms with foreground edges, action at mid-depth and a recognizable background landmark. Let practical light affect nearby surfaces. Reuse geometry and reset transforms when seeking back from later shots.

When developing a full YouTube package, sketch two distinct ways to show the same contradiction or premise hook before detailed animation. Try a matched comparison and a reaction with the hero prop or rule counter visible. Keep the `urban-clay-diorama` soft-matte vinyl/clay PBR identity (zero black ink outlines), separate the focal element from the diorama background with light and scale, and let the title supply context the image lacks. Record what remains recognizable at phone size and which version was actually published when known.

## Production handoff

If available, consult the field guide and copy the [worksheet](../../../channels/unwritten-stories/skills/unwritten-stories-visual-direction/template.md) into the episode notes for production work. See [The Return Slot](../../../channels/unwritten-stories/skills/unwritten-stories-visual-direction/example.md) for the expected depth. Use only the relevant sections for a targeted revision.

Deliver an approved look sheet, character and set references, lens and light plans, graphics and caption tests. Resolve illegible clues and premature disclosures before locking coverage.

When available, apply the [channel handoff rules](../../../channels/unwritten-stories/skills/unwritten-stories-quality-review/handoffs.md).
