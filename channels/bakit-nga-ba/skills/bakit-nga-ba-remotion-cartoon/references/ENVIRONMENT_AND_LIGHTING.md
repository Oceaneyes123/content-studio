# Environment Design, Lighting & Diegetic Graphics Reference

## 1. Scoped `StageSet` Architecture (`WorldStage`)
- Never pack 6 barren grass pads into one scene. Build **2–4 dense `StageSetHandle` locations** in `sets.ts`.
- `WorldStage` automatically toggles `set.group.visible` per shot (`setId`, plus optional `portalSetId` during `portalFlyThrough`), keeping draw calls `< 80` per set via `Batch`.

## 2. 3-Plane Composition & Interior Rooms
- **Foreground (`1.5–3.5 m` from lens):** Hanging `addSwayingBanderitas`, doorway jambs, foliage, or `Rear`-facing spectator shoulders softened by `LensBlur`.
- **Midground (`4–9 m`):** Hero props, actors, and readable signage.
- **Background (`12–90 m`):** `addHeritageHouse`, hills, `addStylizedTree` (`WIND` auto-ticked by `StudioSceneComposer`).
- **Enclosed Interiors (`buildInteriorRoom`):** 3-wall stage-box with wainscot dado, patterned wallpaper, boolean window cutout, ceiling rafters, and hanging pendant `PointLight` + `makeLightConeMesh`.

## 3. Practical Light Pools & `CardMaterial`
- Pass each set's `practicals: PracticalLightSample[]` into `StageSetHandle`.
- `CardMaterial` automatically preserves `#161219` black outlines while blending screen-space key/rim lighting and warm proximity glow from nearby practical lamps onto 2D character cards.
- **9 `LightPresetName` Moods:** `bright_day`, `window_day`, `golden_hour`, `overcast_tension`, `warm_workshop`, `moody_interior`, `festival_dusk`, `moonlit_night`, `spotlight_reveal`. Use `lightPresetEnd` on a shot to smoothly interpolate lighting across a story turn.
- **Default to neutral key and fill, indoors and out.** Start ordinary scenes with `bright_day`, but check rendered whites and grays: its cream key and tan ground bounce can still read amber. Neutralize the offending light before changing the grade.
- **Use warm lighting only when the shot needs it** to show a story-relevant source or time of day, such as a visible fire or an explicit sunset. Record the reason in the shot plan. Keep amber local to that source when possible; a kitchen, library, or workshop alone is not a reason to use `warm_workshop`.

## 4. Diegetic Typography & Macro Inserts (`src/engine/kits/diegeticGraphics.ts`)
- `makeSignboardMesh` — High-DPI (`1024x512`) shop/plaza marquee signs.
- `makeDocumentProp` — High-DPI (`1024x1280`) ledger, receipt, rulebook, or clipboard with optional stamp.
- `makeHandwritingReveal` — Progressive text + underline reveal with live `penSocket` for `PropSocket` IK.
- `AnimatedDiagramBoard` — Configurable chalkboard (`label`, `drawSchematic`) with live `penSocket`.
- `makeFlipCounter` & `makeCutawayDiagram` — Mechanical flip-scoreboards and animated dashed trajectory diagrams.

## Painted environment workflow
1. Board one vertical wide, one action frame and one close-up per location. Identify era, region, dominant color, accent, light source and a clear silhouette behind the actor.
2. Give each location a recognizable structure. For an Iloilo stall use a shaded service opening, stitched canopy, supports and tiled apron. For a dining room use deep window reveals, pane reflections, joinery and a view beyond. Verify period details before dressing historical scenes.
3. Use shared engine materials for grain along timber, staggered seams in pavement, grout on floors and brushed highlights on steel. Keep marks broad enough for phone viewing. Match repeats to dimensions and avoid baking directional shadows into moving props.
4. Ground props with contact shade. Keep distant roofs cooler, quieter and thinner in ink. Use one restrained movement tied to absolute scene time. Batch static objects separately from moving parts.
5. Compare against the Mang Inasal pilot with the same lens and grade. Keep strong contrast for faces, food and the story action.

### Shared engine tools
- Use `paintedFinish(name, repeatMeters)` for oak, timber, plaster, mint, tile, asphalt and steel. Start with 1.32 m for four tiles. For miniatures, scale the repeat to match the model.
- Call `batchScenery(group)` once after building static meshes. It projects textures in group space. Put moving parts in subgroups or add them afterwards. Add `contactShade` after batching at the receiving surface height.
- Use `steamWisps` for food and grills. Animate scale and position from absolute time in the set tick. Keep opacity low over actors.
- Try `window_day` for neutral interior side lighting. For a tabletop world, tune `EpisodePlanData.ink` near and far distances to the actual camera range. Check faces, signs and distant windows at phone size.

For arcs and cranes, check the nearest foreground object and the far set boundary at mid-travel. Keep shadows and reflected highlights stable across the path.

Use direction.lighting key and fill as end multipliers and rim for card separation. Set locationGrades by set ID. Add windowLight, atmosphere or ripple to a set once and call the returned functions from onTick (seconds for light and dust, normalized progress for a ripple). Keep additional shadow lights within the render budget.
