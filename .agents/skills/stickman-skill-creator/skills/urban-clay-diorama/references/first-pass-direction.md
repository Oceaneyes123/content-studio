# First-pass direction and acceptance

Use this for production animation, especially a story's opening minute. It abstracts the visual lessons demonstrated by the polished opening of a previous clay production; it is not a shot template. Do not copy its cast, setting, conflict, props, or timing. In a new story choose the visuals that best communicate that story.

## Plan the visual rhythm before detailed modeling

- In the first 1–2 seconds show a concrete, immediately recognizable action, situation or contradiction. Communicate the hook with the image, not a title card, floating narration text or an establishing panorama alone.
- First 10 seconds: aim for meaningful visual changes every 1–3 seconds. Across 10–60 seconds aim for 2–4 seconds (occasionally up to 5). These are starting ranges, not a cutting formula. A reveal, a character reaction, a change of scale, an object entering frame, a meaningful action or a motivated camera move can count; generic drift, blinking or an arbitrary cut alone does not.
- Prefer one sentence/visual thought per shot for narrative work; split a long sentence when its visual meaning changes. A brief setup/payoff pair may share the same composition when the visible state changes. For a longer explanation or an emotional moment, let it breathe; state why and keep visual attention intentional.
- Cut on a new question, action, discovery, emotional turn, or change of viewpoint. Avoid more than two consecutive shots that repeat the same subject, scale and angle unless the match makes a state change unmistakable. Do not cycle angles by shot number or pick randomly. Establish geography first, then use cause, detail, reaction, consequence; repeat only where it helps comprehension.
- For dialogue, show listeners' responses and spatially coherent reverse angles rather than repeatedly showing the speaker front-on. For a critical clue or transaction, use an object-scale insert only as long as reading requires, then return to the actor's reaction. Reserve locked evidence/comparison and deliberate shock holds; other shots have low-amplitude continuous motion or a motivated move. Never shake or pan merely to satisfy motion metrics.
- Review the sequence muted at phone scale: by 10 seconds the viewer should understand the key image/question; by 30 seconds something should have developed rather than reiterated the hook; by 60 seconds there should be a meaningful consequence or progress toward a payoff. Respect the script, and don't force a premature reveal.

## Build each shot from intent and physical staging

Before adding polish, author: visual purpose; focal subject; start/change/end action; camera scale/side/height and path; actor/prop marks; readable clue and earliest reveal; incoming/outgoing state; purposeful lighting. Choose appropriate shot size, e.g. wide for geography, medium for interaction, close for emotion, insert for evidence, over-shoulder for readable screens. Set these per shot, not from a cyclic preset. Work in the existing scene scale. Camera must not intersect set geometry; protect 8% headroom on normal medium/close portraits, faces, eyelines, and any hero prop's readable side. Intentional extreme crops may be composed separately.

Stage the physical action before adding secondary movement:
1. Establish body weight and support, use eyes -> head -> chest -> root for motivated turns; offset other characters' reactions. Pose brows, gaze and mouth appropriate to the beat; reserve mouth speech for on-camera dialogue. Do not animate a character speaking the narration.
2. Define contact points and when they occur. Hand reach -> contact -> reaction/release; for buttons use the actual fingertip and button world positions and the same contact phase for interface feedback. Handheld objects attach to palm sockets; transfers change ownership once. Test actual reach and clearance.
3. Use distance-coupled locomotion, clear obstacle paths, planted feet at the world support plane, and valid seats/bed supports. Clothing and footwear match the activity; verify furniture, limbs, hair, hands and props do not overlap unintentionally.
4. Establish three depth planes with purposeful props and background details. Lead attention with key/fill/rim, contrast, contact shadows and practical light; use warm/cool mood or depth cues when motivated rather than applying a fixed palette change everywhere. Readable diegetic text belongs to the object and remains legible at phone scale. Keep captions/debug overlays separate.

## One request, internal quality loop

Do not hand over a first blocking pass as a polished draft. Build the opening as a small vertical slice, then use the same gate throughout the production. No new approval is required for reversible internal corrections within the requested scope.

1. Plan shots and a shot-specific verification target (e.g. required actor action delta, actual finger/prop distance at contact, foot grounding when planted, or projected clue bounds). If only visual evidence can establish the target, explicitly mark it for inspection instead of inventing a numeric result. Include start/contact/end for transient actions, not just a midpoint.
2. Evaluate the real scene on the existing timeline. With the optional reusable [opening-review.mjs](../lib/opening-review.mjs) helper, pass shot records, a synchronous absolute-time evaluator and a map of episode-specific measured callbacks. Use the four camera modes `LOCKED_EVIDENCE`, `SHOCK_HOLD`, `MOTIVATED_MOVE`, `SUBTLE_DRIFT`. The helper checks the full intersecting opening window (default 60s), finite and correct shot states, reverse-seek consistency, position/rotation/zoom drift and unintended sustained holds. It surfaces long shots for cadence review, not automatic cuts. Missing shot-specific checks remain unreviewed. It is not a rendering or collision detector.

   ```js
   import { auditOpening } from './lib/opening-review.mjs';
   const report = auditOpening({
     shots: board.shots,
     sampleAt: t => episode.seek(t, { draw: false }),
     checksByShot: measuredChecks, // per-shot [{label, test(frames, times, shot)}]
   });
   // Inspect report.failures, report.unreviewed and report.cadenceReview.
   // For a visually assessed beat use {label, reason} and inspect it.
   ```

   Adapt the import path and sample adapter to the production. The evaluator returns `id, position[3], quaternion[4], fov`, plus actual `visible`, `poses` and `qaState` for scene state relevant to repeated seeks. The helper snapshots these, but does not itself know any character's geometry. If using another engine, run equivalent checks and record actual measurements; do not silently omit verification. Use dense (24fps or native fps) checks around physical contacts and walking/turning; the 0.25s camera sweep is not enough for these transient events.
3. Render every opening shot at midpoint and the frames before/after each cut. Add start/contact/end and 24fps bursts for handoffs, walking, sitting, expression changes and physical interactions. Visually inspect contact sheets and bursts, then play the opening uninterrupted at normal speed and at phone size. Test UI readability, intended focus, expression, grounding, prop clearance, repeated composition, and story meaning. Check the full remaining sequence by the same principles. A passing numerical report is not visual approval.
4. Record issue -> concrete correction -> same-shot recheck. Fix visible failures and rerun before sign-off; if a corrected shot impacts adjacent continuity, inspect those too. Revisit the shot design if repeated patching cannot meet the intent; don't hide errors using captions or needless cuts. Stop when blocking defects are resolved and visual evidence reviewed, or clearly report the remaining blocker and what was not inspected. Preserve script, narration timings and caption settings unless explicitly asked to change them.

The handoff should be a playable, self-reviewed animation with an honest short QA record: window and shots covered, objective results, visual review status, purposeful holds, corrections, unverified items. No full video export or new voice generation is required for this visual gate. Never claim that a single user prompt guarantees the same subjective quality as the benchmark; the internal review loop and a later fresh-story pilot are how we establish that.
