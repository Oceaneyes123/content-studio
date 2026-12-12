# Cinematography, Character Acting & Choreography Reference

## 1. Shot Archetype Grammar (`CameraDirector`)
Alternate shot scales (`>=30%` distance or `>=30°` angle change on same-subject cuts):
- `lowAngleHero` / `establishingWide` — Reveal scale, architecture, and crowd context (`fov: 32–34°`).
- `portalFlyThrough` — Glide past foreground framing or through open doorways while racking focus (`focusDist -> focusDistEnd`).
- `twoShot` / `overTheShoulder` — Frame foreground listener at the screen edge, facing the speaker or prop with their back to the camera.
- `macroInsert` (`holdStyle: "authored"`, `dist: 1.4–2.0 m`) — Track the working hand or mechanism with a short reframe and continuous push; preserve readable `tier=3` (`1800x3000`) detail.
- `reactionMCU` (`holdStyle: "authored"`, `dist: 2.1–2.6 m`) — Push into the reaction with a motivated lens/roll accent, not a locked portrait.

### Camera authoring
- Follow the [sequence plan](CAMERA_CHOREOGRAPHY.md). Base direction, timing and roll on blocking. Never alternate them by shot index or add handheld breathing.
- Author `keys` in absolute episode seconds. Each intra-shot reframe has its own `durSec` of about `0.6–1.0 s` (`18–30` frames at 30 fps), independent of the shot duration.
- For a creeping approach, start with exponential `pushRate` around `0.045` per second. Use zero when the action needs stable framing. Negative values provide a motivated pullback. Avoid combining an aggressive endpoint dolly with another full push that crops the subject.
- Change target, position, lens, and modest roll to follow a physical action, reveal evidence, or land a reaction. Reuse the archived `story.ts` camera beats as authoring references, not an automatic random-motion generator.
- Set `holdStyle: "authored"` to preserve the authored trajectory without procedural wobble. Verify focus after the push, portrait framing throughout each glide, and loop framing at the final visible frame.

## 2. Transition Rules
- **BANNED:** Opacity crossfades (`XFADE`) between two scenes (creates ghosting & doubles GPU cost).
- Keep related action in one keyed shot when the path is clear. Use `transitionIn: "cut"` on gaze or action for a spatial jump, time change or unreadable travel.
- For `matchFollow`, manually match projected position, apparent size, direction and speed across the boundary. The flag alone suppresses whip motion and does not align subjects.
- Reserve whip pans or zooms for sudden changes of attention. Check directional blur and the timed whoosh in playback. No transition quotas.

## 3. Acting & `PropSocket` Hand Targets
- Check that the actor or prop is visible during its action, especially in the moving portrait crop. Project the head and silhouette, then inspect a rendered wide and a short motion sequence. Prefer a safe aisle position or an on-screen reaction time before changing an approved camera. Off-screen beats do not restore visible ensemble action.
- Give each actor a story task and its own cue times. Separate the action, the listener's delayed reaction, and the background consequence. Use measured word timings or existing event cues, not a global wave or synchronized crowd pose.
- The shared rig has no procedural walk cycle. Waypoints place and turn actors without animating steps. Prefer cuts or off-screen blocking over sliding a standing card onscreen; author shot-specific footwork only when seeing the walk matters.
- `ActionBeat.endSec` bounds the expression and gaze window. Physical gestures finish within `min(0.9, endSec - startSec)` seconds by default; set `actionSec` for a deliberate duration. Add separate short beats for repeated actions. `nod` and `shakeHead` provide bounded agreement and objection. Idle actors do not oscillate their heads.
- `makeSpectatorCrowd` authors staggered, repeated cheer beats only inside `cheerWindow`. For distinct ensemble tasks, author individual actor tracks instead of extending the generic crowd generator.
- Bind prop motion to its cause. A controller button responds to an attempted input; a CRT reacts to a tap; current crosses contacts after seating. Do not add decorative motion merely to keep pixels changing.
- `patSurface` lifts the socket-bound hand and returns to contact at `startSec + 0.42 * actionSec`, using the default duration when omitted. Match that contact time to the prop response and existing audio cue. Inspect both hands and reverse seeks.
- Whenever a character turns a crank, applies tape, writes on a board, or holds a 3D mechanism, attach a `THREE.Object3D` socket in `sets.ts` and bind `rightHandSocket: "<socketName>"` in `ActionBeat` so `ChoreographyStage` can use the socket as a wrist target. Check the hand position in playback.

Review directed shots at start, midpoint, arrival and contact. Check the focus pull after the gaze shift. Keep card angles shallow and cut to a reaction after the action settles.
