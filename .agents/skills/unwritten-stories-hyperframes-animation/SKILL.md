---
name: unwritten-stories-hyperframes-animation
description: Build or revise Unwritten Stories HyperFrames and Three.js videos from approved storyboards and reviewed word timing. Use for composition, acting, captions, audio, and video audits.
---

# Unwritten Stories — hyperframes animation

## Standalone workflow

Project helpers, linked skills and worksheets are optional. In a fresh HyperFrames project build one timed root with a paused timeline. At time t choose the active shot, evaluate its local time and set absolute transforms, visibility, light, captions and camera from the same clock. Cache assets rather than integrating motion from prior frames. Define contacts as time, actor, target and ownership change. Sample just before, during and after contact. Compare backward seeks, direct seeks and continuous playback at the same instant. Inspect a transition, a planted step and a prop transfer at full speed. Keep missing render or playback evidence explicitly open.

## Preview before rendering

- Do **not** render the video (MP4 or final export) unless the user explicitly asks to render it.
- Only show the preview using the **HyperFrames player**.

Consult hyperframes-core, hyperframes-animation and hyperframes-audio when available. Keep index.html responsible for the timed root, one paused GSAP timeline and framework-managed tracks. Pin vendors locally. Build characters, worlds, expressions, and rule-economy overlays by importing from [urban-clay-diorama](../../../stickman-skill-creator/skills/urban-clay-diorama/SKILL.md) (`createUrbanClayCharacter`, `createUrbanClayEnvironment`, `createUrbanClayMaterialLibrary`, `evaluateExpressionTimeline`, `createHudCard`, `createHoloRing` from `stickman-skill-creator/skills/urban-clay-diorama/lib/`) rendered at **16:9 (`1920x1080`)** by default—preserving soft-matte vinyl/clay PBR shading, **zero black ink outlines**, glossy catchlight oval eyes, FK joint hierarchy, and explicit `y = 0` grounding with soft contact shadow discs. Keep worlds.js, choreography.js, appearance overrides, reactions, foot placement and cues in the episode. Bundle the shared library directly. Avoid copying it into the episode. Use channel shared helpers selectively. Evaluate all layers from absolute seconds on every seek. Seed variation (`mulberry32`). Never integrate state from the preceding frame.

Block root and balance first using **continuous 24fps locomotion**. Prohibit translating actor roots via smoothstep (`placeActor(x0 + dx*p, ...)`) without matching world-locked foot targets (`footTargets`) or distance-coupled stride phases. Turn before walking. Drive stride from travelled distance with planted supports, toe release, heel landing and pelvis transfer, and ease pelvis height smoothly across walk-to-stand transitions (`0.18–0.25s` blend) to eliminate vertical hip snaps. Shorten cautious steps, quicken frightened ones and let exhausted weight settle. Ease seated transitions through support changes. Stage strong silhouettes and test anticipation, acceleration, curved paths, overlap and follow-through. Apply weighted acting, gaze and breath before solving constrained limbs last. **Ban clamping unreachable hand targets in mid-air** (`safe()` shoulder-radius clamp without moving feet): when a prop socket exceeds comfortable reach (`~0.55 * scale`), shift the actor's stance/torso first. Aim each hand at its own **surface-normal grip socket** on a shared prop (palm anchor offset along outward surface normal by half hand thickness, wrist aligned to prop edge tangent, opposed thumb behind back plane, fingers clear of text/portrait UV regions). Check reach warnings and elbow clearance. Animate doors around hinges and drawers on rails. Preserve grips while speaking. Validate walk and turn paths against furniture and prop bounds so characters route cleanly around obstacles without clipping.

Standardize staggered turn/reaction lead times (`eyes at t0`, `head at t0 + 0.08s`, `upper chest at t0 + 0.16s`, `root/step at t0 + 0.24s`) and stagger multi-listener reactions by `0.12–0.25s`. Use asymmetrical brows for doubt, searching eyes for panic and deliberate **stillness gating** (`stillness` `0..1`) that attenuates procedural breath, neck sway, brow asymmetry, and eye micro-drift to zero during `SHOCK_HOLD`, `LOCKED_EVIDENCE`, and intense listening beats. Seed blink intervals and idle phases deterministically by **unique actor instance ID** (never preset archetype). Respect each shot's boarded camera motion tag—forbid global "never-zero" handheld retrofits across entire episodes; bind handheld amplitude strictly to the tag (`0.0` for `LOCKED_EVIDENCE` and `SHOCK_HOLD`). Drive character jaw and mouth motion strictly from direct quoted on-camera dialogue spans or verified visemes; never feed global narrator voiceover words to characters during narration or flashbacks. Keep independent facial channels. Preserve approved dialogue and timing through revisions.

For optional examples, see the [working reference](../../../channels/unwritten-stories/skills/unwritten-stories-hyperframes-animation/reference.md) and [channel workflow](../../../channels/unwritten-stories/README.md).

For each decisive comparison, derive the visible change, device display, reflection and linked sound cue from the same timed event or recorded story state. Preserve deliberate differences between recorded footage and live action. Seek to the plant, change and payoff in both directions. Compare the actual frames at phone size. Check that the actor can perceive the clue before reacting and that a caption, light change or stray frame never reveals the answer early.

## Production handoff

If available, consult the field guide and copy the [worksheet](../../../channels/unwritten-stories/skills/unwritten-stories-hyperframes-animation/template.md) into the episode notes for production work. See [The Return Slot](../../../channels/unwritten-stories/skills/unwritten-stories-hyperframes-animation/example.md) for the expected depth. Use only the relevant sections for a targeted revision.

Deliver a reproducible episode composition, seek tests, contact evidence and motion previews. Fix physical failures and preview/export differences before full delivery. Serve local audio/video review pages over an HTTP Range-capable (`206 Partial Content`) server so timeline seeking works reliably instead of plain `python -m http.server`.

When available, apply the [channel handoff rules](../../../channels/unwritten-stories/skills/unwritten-stories-quality-review/handoffs.md).

## Opening quality gate

Before handing back a playable clay episode, apply the shared [first-pass direction and acceptance](../../../stickman-skill-creator/skills/urban-clay-diorama/references/first-pass-direction.md) to the opening minute and repeat the same visual quality standard throughout. Correct staging, camera, movement, legibility and continuity defects internally before the first handoff. The pacing targets are visual storytelling guides, not instructions to retime narration or force hard cuts.
