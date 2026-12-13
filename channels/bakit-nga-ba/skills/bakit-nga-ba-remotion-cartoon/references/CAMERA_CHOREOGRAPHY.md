# Camera choreography

Plan the viewer's next discovery before choosing a move. Use the approved narration and verified alignment in seconds. Keep the channel's own designs, blocking and staging. The [motion study](reports/motion.md) supplies rhythm references only.

## Build the sequence

1. Start with a question the picture can raise. Show the unusual result early. Establish enough geography to follow the cause.
2. Identify what carries attention into the next beat. A glance can lead to a hand, the hand to a switch, the switch to a dark room. Keep a recognizable landmark during travel.
3. Mark the instant the evidence must be readable. Work backward from arrival to the move start. In [CameraDirector authoring](CINEMATOGRAPHY_AND_ACTING.md), a later key's `sec` starts the glide. For arrival at 4.20 s with `durSec: 0.75`, start at 3.45 s. The first key establishes the opening pose.
4. Give the viewer time to see the result before another move. Delay secondary reactions so they do not compete with contact. In a crowded scene, let the camera reveal distinct tasks while other actors settle.
5. Escalate by revealing more distance, scale or urgency. Slow down for mechanisms. Let the payoff breathe. For a loop, match the final visible framing and motion to the opening.

## Stage the opening reveal

Name what viewers see immediately and what they discover next. Time the reveal to the action. A repeated phrase like “Akala mo ba” supplies no camera cue by itself.

- **Comparison** — Hold a wide shot when viewers need to see several price displays change together. A pan could hide the coincidence.
- **Missing context** — Start tight on a diner juggling a tray. Pull back as they turn to show why they have nowhere to sit.
- **Consequence** — Follow a rolling coin until it stops beside an empty wallet. Let the viewer register the result before cutting to a reaction.

If the opening repeats a recent setup, change the action or reveal order first. A faster zoom leaves the same story beat intact.

## Choose a path

| Story need | Camera and blocking |
|---|---|
| Follow an object | Track alongside it with room ahead. Show release and destination. Let it arrive before following the observer's reaction. |
| Connect two people | Truck sideways on a gaze shift. Keep the first shoulder near the edge until the listener takes focus. Maintain the conversation axis. |
| Reveal scale | Crane up or pull back from a familiar detail. Keep the original subject visible as a size reference. |
| Discover a hidden cause | Tilt from the symptom to its source or use a shallow orbit past an obstruction. Stage foreground, action and background at different depths for parallax. |
| Enter a space | Pass a recognizable door frame. Shift focus to the destination as it clears. Keep the path clear of walls and card edges. |
| Emphasize realization | Let the eyes change first. Push toward the face, then settle while the expression reads. |
| Explain a mechanism | Approach the working part. Match its shape and direction into an illustrative cutaway. Track the physical change from input to output. |
| Redirect abruptly | Use a whip only when the subject's sudden turn or an offscreen event warrants it. Cut if the move hides the important action. |

Use intermediate position and target keys for staged paths. Preview each segment because keyed positions alone do not guarantee a smooth arc or moving-target lock. Keep the lens stable when parallax is doing the work. Use roll for a visible loss of balance or shift in orientation, then recover with the subject.

## Rhythm at 30 fps

The study found roughly six moves per ten seconds, a typical 23-frame glide with about ten frames each of acceleration and deceleration, and five clear whip pans in 18 minutes. Multiple moves can occur inside one shot. Treat these as comparisons during review. Never add motion to hit a count.

For a first blocking pass, try eyes leading a turn by 3-6 frames, the camera trailing a moving hand by 2-5 frames, and a listener reacting 4-10 frames after the result. For a fast contact, frame the destination 2-4 frames early. Reveal the result only when the action causes it. Adapt these offsets to the actual performance.

## Worked board for a television gag

Illustrative seconds only. Replace with episode cues. Keep the first three beats in one room and preserve the television's screen position across the cutaway.

| Seconds | Trigger and purpose | Path and arrival | Acting and exit |
|---|---|---|---|
| 0.00-1.60 | Static raises the question of who is watching | Pull back from the screen to include the child by 1.20 | Child looks right toward an approaching adult. Leave room on the right. |
| 1.60-2.80 | Follow the glance to reveal the adult's intent | Truck right into a two-shot by 2.35, keeping the casing low in frame | Adult raises a hand. Eyes drop to the casing. |
| 2.80-4.20 | Show what changes the picture | Follow the hand down from 2.90 to 3.60. Keep hand and screen together for contact at 3.70 | Picture returns on contact. Child reacts at 3.95. Settle on the flicker. |
| 4.20-5.80 | Explain the flicker | Push toward the casing by 4.95. Cut on aligned detail to a conceptual interior view | Follow the connection shifting into place. Finish on the visible result. |

Review using [motion QA](QA_GATES.md). If an essential action disappears, adjust blocking, travel or framing while preserving approved dialogue and timing.

## Directed shots
Use ShotSpec.direction for normalized travel and focus windows. Supply camPos, target and optional endpoints. A bend is the offset in metres at mid-travel. Use an arc to separate overlapping objects, track for a moving subject, and lock the camera during dense diagrams. Keep legacy keys separate. Lens presets specify vertical FOV. Review the full path in 9:16.

## Coverage and rails
Set direction.coverage to discovery, reaction, demonstration, pursuit or comparison. These supply lens, travel, easing and depth defaults. Override fovEnd or dofBlur for tight framing. An orbit rail uses degrees around the initial target and optional rise in metres. A cubic rail uses two absolute control points and camPosEnd. Choose a rail or bend. Set follow.at to the same pure episode-time position function used by the subject, with weight in [0,1] and optional lagSec. Keep the gaze and camera independent of previous renders. Check the start, arrival and any occlusion between them.

## Vertical framing
Use a spline rail with via points and linear easing for roughly constant travel speed. Set optics.mm and sensorHeight in millimetres (36 mm portrait default). Aperture scales the illustrated blur and breathing adds a small FOV change over a rack. Use focusOn.actor for head tracking or focusOn.socket for animated set props. Actor focus uses the head anchor as an eye-line estimate.

Supply framing.points(seconds) with crown, wrist and prop edges in set coordinates. Pick shorts, reels, tiktok or clean guides. Fit adjusts FOV up to maxFov. Author framing.obstacles as minimum and maximum world box coordinates for walls along the line of sight. The camera can move forward abruptly around an obstruction. Inspect the full move and revise the rail for a smooth path.
