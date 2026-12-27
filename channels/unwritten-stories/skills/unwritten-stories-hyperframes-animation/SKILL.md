---
name: unwritten-stories-hyperframes-animation
description: Build deterministic HyperFrames, Three.js and GSAP performances from approved boards.
---

# Unwritten Stories — hyperframes animation

## Preview before rendering

- Do **not** render the video (MP4 or final export) unless the user explicitly asks to render it.
- Only show the preview using the **HyperFrames player**.

Follow hyperframes-core, hyperframes-animation and hyperframes-audio. Keep index.html responsible for the timed root, one paused GSAP timeline and framework-managed tracks. Pin vendors locally. Import createLowPolyActor from the [channel character engine](../../characters/README.md) by default. Keep worlds.js, choreography.js, appearance overrides, reactions, foot placement and cues in the episode. Bundle the shared rig directly. Avoid copying it into the episode. Use channel shared helpers selectively. Evaluate all layers from absolute seconds on every seek. Seed variation. Never integrate state from the preceding frame.

Block root and balance first. Turn before walking. Drive stride from travelled distance with planted supports, toe release, heel landing and pelvis transfer. Shorten cautious steps, quicken frightened ones and let exhausted weight settle. Ease seated transitions through support changes. Stage strong silhouettes and test anticipation, acceleration, curved paths, overlap and follow-through. Apply weighted acting, gaze and breath before solving constrained limbs last. Aim each hand at its own world anchor on a shared prop. Check reach warnings and elbow clearance. Animate doors around hinges and drawers on rails. Preserve grips while speaking. Validate walk and turn paths against furniture and prop bounds so characters route cleanly around obstacles without clipping.

Eyes lead head and torso. Stagger listener reactions. Use asymmetrical brows for doubt, searching eyes for panic and deliberate stillness for shock. Vary blink phases. Drive character jaw and mouth motion strictly from direct quoted on-camera dialogue spans or verified visemes; never feed global narrator voiceover words to characters during narration or flashbacks. Keep independent facial channels. Preserve approved dialogue and timing through revisions.

Use the [working reference](reference.md) and [channel workflow](../../README.md).

For each decisive comparison, derive the visible change, device display, reflection and linked sound cue from the same timed event or recorded story state. Preserve deliberate differences between recorded footage and live action. Seek to the plant, change and payoff in both directions. Compare the actual frames at phone size. Check that the actor can perceive the clue before reacting and that a caption, light change or stray frame never reveals the answer early.

## Production handoff

Read the field guide above. Copy the [worksheet](template.md) into the episode notes for production work. See [The Return Slot](example.md) for the expected depth. Use only the relevant sections for a targeted revision.

Deliver a reproducible episode composition, seek tests, contact evidence and motion previews. Fix physical failures and preview/export differences before full delivery. Serve local audio/video review pages over an HTTP Range-capable (`206 Partial Content`) server so timeline seeking works reliably instead of plain `python -m http.server`.

Follow the [channel handoff rules](../unwritten-stories-quality-review/handoffs.md).
