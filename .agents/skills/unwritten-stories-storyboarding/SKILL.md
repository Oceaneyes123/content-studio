---
name: unwritten-stories-storyboarding
description: Turn an approved Unwritten Stories script and measured narration timings into a storyboard with camera, acting, props, lighting, and sound cues.
---

# Unwritten Stories — storyboarding

## Standalone workflow

Use a plain shot table when guides and templates are absent. Each row carries shot ID, time in/out, word range, screen direction, camera mode and path, subject action, clue state, incoming and outgoing prop owner, contact time and sound ID. Sketch a top view for each set. Mark fixed landmarks, focus distances and axis crossings. Test the board as a muted sequence for cause and effect, then against the exact recording for coverage. Preserve the first and last frames of each transfer. Without reviewed audio, deliver provisional beats and leave timing approval open.

Map scenes by situation, beats by change of meaning and shots by viewpoint—staged for **16:9 widescreen `urban-clay-diorama` 3D sets** ([urban-clay-diorama](../../../stickman-skill-creator/skills/urban-clay-diorama/SKILL.md): tactile miniature/cutaway dioramas, interiors, streets, studio desks, chunky vinyl/clay characters with glossy catchlight eyes, and `createHudCard`/`createHoloRing` rule-economy counters when needed). Use timing.json word indices and seconds. Check script and WAV hashes and reviewed flags. CSV belongs to legacy imports. SRT permits rough planning only. Cover every spoken word exactly once, assign pauses and final tail explicitly. Target one sentence per shot whenever possible (two short paired sentences max); split longer passages into inserts, listener reactions or environment cutaways instead of multi-sentence static holds. Assign every boarded shot one explicit camera motion tag from the 4-mode contract:
- `LOCKED_EVIDENCE` (`0.0` drift; identical lens/transform across baseline and payoff)
- `SHOCK_HOLD` (`0.0` drift; intentional stillness after recognition)
- `MOTIVATED_MOVE` (authored dolly, truck, pan, or tilt tied to actor/attention vector via `shared/camera-director.js`)
- `SUBTLE_DRIFT` (low-amplitude cabin/handheld breathing during transitional dialogue)

Draw overhead plans with measurements, actor routes, furniture, door swing, light sources, axis, eyelines, clues and camera clearance. Carry wardrobe and prop ownership across cuts. Use sound before a cut to summon attention (J), carry it over a reaction (L), match shapes for comparison, cut during action for continuity or intercut simultaneous causes. Delay the reverse angle for tension. Hold when the viewer needs time to search. Enforce a **unified `<= 20%` flat-insert budget**: group tabletop paper props (certificates, guestbooks, ledgers, photos, plaques, floor mats) together with phone/monitor UI screens (`max 2` consecutive flat inserts). Stage at least `50%` of document/device beats with actor presence in depth (over-the-shoulder, three-quarter hand manipulation, or foreground silhouette + background reaction) rather than top-down planar rectangles. Orient any readable prop insert so its text baseline stays within **`±35°`** of the viewer's horizontal axis (no upside-down reads). Whenever a recurring device or hero prop returns, vary its physical setting, surface, angle, lighting, and interaction context instead of repeating one template.

Preview timed silhouettes, rough light, camera and temporary cues against reviewed audio. Reject geography errors, idle exposition or early spoilers before building assets.

For optional examples, see the [working reference](../../../channels/unwritten-stories/skills/unwritten-stories-storyboarding/reference.md) and [channel workflow](../../../channels/unwritten-stories/README.md).

Board the opening disturbance (`0:00–0:15`) before coverage: require Shots `S01–S03` to show **both halves of the promised contradiction visually** (inside one split-depth frame or one matched A/B cut) within the first `10–15 seconds`, understandable with audio muted. Test the opening once muted for action and once audio-only for the question. For each decisive clue, link the ordinary state, changed detail, test, reaction and eventual payoff to shot IDs. Allow time to notice the change before explaining it. Match framing when viewers must compare two states. Vary repeated screen beats through physical consequences.

In the animatic, flag stretches of roughly a minute where the viewer’s belief, risk or emotional investment stays fixed. Compress repeated warnings or add a consequential choice. Preserve intentional search time and silence. If the climax relies on a speech, stage the earlier evidence again from the angle that makes the answer visible. Route missing story logic back to writing before changing approved lines.

During narrated conversations, give the character a task that changes with the dialogue. Show the decision through an interrupted action, such as stopping short of boarding a bus. For repeated routines, establish one view and vary a meaningful detail before breaking the pattern. Keep proof shots still enough to compare and preserve silence where a reaction is the payoff.

For long-form YouTube stories, preview the first 30 seconds against measured narration before extending the board. Mark the first disturbance, visible or audible proof, personal consequence and next development with shot IDs and seconds. At phone size, check that viewers can compare the key details without reading tiny UI. Use a physical response, sound or changed state to advance the question after the first reveal. Flag gaps in approved narration for review.

## Production handoff

If available, consult the field guide and copy the [worksheet](../../../channels/unwritten-stories/skills/unwritten-stories-storyboarding/template.md) into the episode notes for production work. See [The Return Slot](../../../channels/unwritten-stories/skills/unwritten-stories-storyboarding/example.md) for the expected depth. Use only the relevant sections for a targeted revision.

Deliver a spatial bible, timed shot list, asset list and animatic review. Reconcile word coverage, reveal order and physical continuity before detailed animation.

When available, apply the [channel handoff rules](../../../channels/unwritten-stories/skills/unwritten-stories-quality-review/handoffs.md).
