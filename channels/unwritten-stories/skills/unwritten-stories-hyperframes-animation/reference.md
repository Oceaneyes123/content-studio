# hyperframes animation field guide

## Composition contract

Read the installed HyperFrames core, animation and audio instructions for the runtime in use. Start from the approved board and exact final audio. Record renderer, browser, Three.js, GSAP, font and tool versions. Resolve pinned dependencies from the channel or episode. Verify every asset on a clean start. Never reach sideways into another production.

| Owner | Responsibility |
|---|---|
| index.html | One timed root directly in body, dimensions, duration, track starts, IDs and audio routing |
| world scene | Camera, set, actor rigs, light state and optional post passes |
| choreography | Time evaluation, action windows, prop events, transitions and camera targets |
| Caption and graphic layers | Reviewed cards, screen-safe placement and reveal masks |
| Preparation | Versioned timing input, event compilation, assets and mix sources |

Register a paused GSAP timeline under the root composition ID after assets are ready. Let the framework own media playback. Use either the approved mix or its routed stems once. Keep audio outside picture-only fades. Preview and export the entire composite. Canvas-only capture can omit HTML layers. Compare identical times including overlays, captions and fades. Check the first frame, final audio tail and end-screen clearance.

## Seek-safe evaluation order

Evaluate absolute seconds, including when seeking backward. Seed variation by stable entity ID. Never depend on previous frames, unseeded randomness, accumulated rotation or wall time. Reinitialize visibility, transforms, material states, mouth and attachments on every evaluation. Use a single authority per property.

```text
sample(t)
  resolve shot, beat, prop owner and disclosure state
  restore neutral state and apply root path, support and torso
  apply acting, gaze, speech and secondary offsets
  update world transforms and solve active contacts last
  update world transforms again and read anchors
  evaluate camera, lights, effects, graphics and captions
  collect projected bounds, contacts and evidence before capture
```

Inspect available helpers before use. A pose blend interpolates values. It cannot enforce a planted hand. A reach solver positions a limb endpoint. It cannot establish fingertip contact by itself. A focus property requires an actual optical effect. Implement missing behavior in the episode only when authorized. Record approximations.

## Choreography recipes

- Walk. Mark facing and destination. Turn through staggered lead times (`eyes t0`, `head t0 + 0.08s`, `upper chest t0 + 0.16s`, `root/step t0 + 0.24s`). Never translate actor roots via smoothstep (`placeActor(x0 + dx*p, ...)`) without matching world-locked `footTargets` or distance-coupled stride phase. Lock the loaded foot in world space during support. Lift heel, release toe and swing the other foot on an arc. Transfer pelvis before loading the new heel, and blend pelvis height smoothly across walk-to-stand transitions (`0.18–0.25s`) to prevent vertical hip snaps. Shorten the final step and settle. Test on a grid with moving and fixed cameras at 24fps.
- Rise. Bring feet under knees, lean over support, unload the seat and extend legs before straightening the spine. Reverse with controlled descent for sitting. Verify seat clearance.
- Reach. Identify a local **surface-normal grip socket**: offset the palm anchor along the prop's outward surface normal by half hand thickness, align wrist orientation to the prop edge tangent, place the opposed thumb behind the prop back plane, and keep fingers outside text/portrait UV regions. Never clamp unreachable hand targets in mid-air (`safe()` shoulder-radius clamp)—if a socket exceeds comfortable reach (`~0.55 * scale`), shift the actor's stance/torso first. Anticipate with shoulder, lead wrist on an arc, align palm, curl fingers on contact and maintain ownership through the carry. At release preserve the prop's world transform before changing parent. Reconstruct transforms analytically on seeks.
- Door or drawer. Derive handle position from hinge angle or rail displacement. Solve hands against the moving handle. If reach fails, shift the actor's stance. Avoid stretching limbs. For two hands use separate grip sockets, one prop authority and independent elbow poles.
- Dialogue. Establish speaker and listener objectives. Let a listener glance at evidence before answering and stagger multi-listener reactions by `0.12–0.25s`. Seed blink intervals and idle phases deterministically from unique actor instance ID rather than preset archetype. Preserve hand constraints while speaking. Use word windows for energy, verified visemes for shapes and a closed resting mouth in silence. Check eyelid coverage, pupil limits and jaw visibility from the delivery camera.
- Shock. Interrupt an existing action, delay the weight shift and let clothing or a held item settle. Drive the `stillness` channel (`0..1`) to attenuate procedural breath, neck sway, brow asymmetry, and eye micro-drift to zero during `SHOCK_HOLD`, `LOCKED_EVIDENCE`, and intense listening beats.

## Camera, effects and verification

Trace camera paths through walls and furniture. Sample just before, at and after each boundary. If a blend overlaps the next transition, shorten it, use an explicit cut or derive the next start from the actual evaluated pose. Verify tracking with moving targets. Bind handheld/drift amplitude strictly to each shot's boarded motion tag (`0.0` for `LOCKED_EVIDENCE` and `SHOCK_HOLD`; never apply global "never-zero" handheld retrofits). Use post passes only after a clean-lighting comparison. Keep particles deterministic and avoid simultaneous independent opacity fades.

Run HyperFrames check. Capture paired frames 1.5–2 s apart in slow scenes plus adjacent contact frames. Review short opening and climax clips, typically 15–20 s each when length allows. Compare playback and randomized seeks at matching times. Diagnose dropped frames with post, shadows and texture resolution isolated one at a time. Restore final settings and retest the encoded output.

## Decision

Deliver a reproducible episode composition, seek tests, contact evidence and motion previews. Fix physical failures and preview/export differences before full delivery.

[Copy the worksheet](template.md) · [Worked example](example.md)
