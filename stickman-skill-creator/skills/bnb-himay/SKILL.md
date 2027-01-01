---
name: bnb-himay
description: >-
  Design and prototype original Bakit Nga Ba vertical explainers using
  illustrated 3D performers, everyday Filipino props, and physically staged
  visual explanations. Use for Himay style development, silent scene previews,
  and visual quality review.
---

# Bakit Nga Ba · Himay

Build a familiar encounter around a single surprising detail. Make the prop that raised the question do the explaining. End on a physical consequence the viewer recognizes from the opening.

1. Read the current Creative Taste brief when authorized and available. Preserve the approved script. Follow the repository feedback protocol for owner decisions.
2. Write three observable beats. **Kita** shows what happens, **Himay** shows why, and **Aha** shows the consequence. Keep these names in the storyboard.
3. Pick a witness, a prop, and a valid demonstration. Choose section, separation, matched comparison, tracing, or replay with the [pacing reference](references/explanation-and-pacing.md).
4. Block the real object, grip, eyeline, and proof. Build local details around the action. Use the [design spec](references/design-spec.md) and [motion reference](references/motion-and-shots.md).
5. Preview at 360 × 640 and 270 × 480 with sound off. Record frames, playback observations, failed checks, and any unverified claims using [acceptance](references/acceptance.md). See [evidence](references/evidence.md) for provenance and review.

## Reference implementation

| Scene | Proof technique | Duration |
| --- | --- | --- |
| [Mani](examples/mani.js) | Sectioned jar, live scale and tare | 9 s |
| [Cashier](examples/cashier.js) | Matched reach with one placement variable | 8.85 s |
| [Fan](examples/fan.js) | Trace from a moving fan and delayed cloth response | 7 s |
| [Turnaround](examples/turnaround.js) | Three performers built from the same rig | 5 s |

Each example exports `createScene({ THREE, width, height })`. Pass the host's Three.js module. The reference was tested with r180. The result exposes `scene`, `camera`, `meta`, `renderAt(seconds, { cameraPreset })`, and `dispose()`. The presets are `shot` (default), `front`, `three-quarter`, and `side`. The scene owns its geometry, materials, and textures. The host owns renderer creation, playback, and teardown.

`renderAt` derives transforms, visibility, camera, and `meta.state` from absolute time. Finite times clamp to the scene interval. Geometry stays allocated across seeks. The beat timings, rig proportions, anchors, and camera logic can also be used with other renderers.

Reuse [studio](lib/studio.js) for color, outlines, resources, and camera. Build performers with [cast](lib/cast.js), room geometry with [sets](lib/sets.js), and cutaways, traces, or readouts with [props](lib/props.js). FK joints retain fixed bone lengths. Solve a two-bone arm against a world-space target for a reach, then evaluate the hand transform for attached props. Keep planted soles at `y = 0`.

See [acceptance](references/acceptance.md) for workshop preview and silent-playback commands.
