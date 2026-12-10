---
name: unwritten-stories-storyboarding
description: >-
  Creates detailed, timecode-synced, production-ready text-based storyboards from
  narration scripts and word-level timing files. Use when the user asks to plan,
  break down, or storyboard a video script into scenes with framing, camera
  choreography, character actions, props, lighting, and audio cues.
---

# Unwritten Stories Storyboarding

Turn the approved script and its reviewed narration timings into `storyboard.md`. Use the studio's `timing.json` or the original project's `timing_words.csv` for word times. Use `timing.srt` for cues when word timing is unavailable.

---

## Step 1: Extract Exact Sentence-Level Timings

Read the measured timestamps first. Match sentence boundaries to the first and last spoken words, and use those times in the storyboard.

---

## Step 2: Author the Visual Continuity & Production Bible First

Before writing Scene 1, lock in a concise **Continuity Bible** at the top of `storyboard.md` so downstream animation and art passes stay 100% consistent:

1. **Art Style & Visual Grammar:** Rendering style, texture language, contrast profile, and color temperature split between locations/moods.
2. **Character Designs & Wardrobe States:** Exact silhouette, facial landmarks/scars, wardrobe per act, and personal items (plus any secondary/shadow characters).
3. **Hero Props:** Exact visual state, text/labels, wear-and-tear details, and when each prop enters/exits.
4. **Fixed Spatial Geography & Room Layouts:** Consistent cardinal layout for every exterior street and interior room (doors, windows, furniture, practical light sources) so camera angles never flip or contradict each other.

---

## Step 3: Scene Breakdown & Required Fields

Break the script into a **new scene every 1–2 sentences** (roughly every 4–12 seconds) so there are no long static stretches.

Every scene MUST include all 7 production fields:

1. **Timecode & Narration:** Exact timestamp range and spoken line(s).
2. **Framing & Visual Composition:** Shot size, camera angle, foreground/midground/background staging, and depth of field.
3. **Camera & Choreography:** Motivated camera movement (dolly, pan, tilt, zoom, Dutch roll, static drift) and subject blocking through space.
4. **Character Actions & Emotions:** Specific physical gestures, facial expressions, gaze shifts, and living micro-reactions.
5. **Environment, Set & Props:** Background details, interactive hero props, and atmospheric motion.
6. **Lighting & Color:** Motivated light direction, practical sources, shadows, and color mood.
7. **Audio (SFX & BGM):** Action-synced sound effects plus music cues (entrances, tension shifts, ducking, and intentional silence dropouts).

---

## Core Videography & Retention Principles (Why These Rules Matter)

Apply these principles to every scene decision so the storyboard prevents downstream visual, continuity, and retention problems before animation begins:

1. **Anti-Static Living Motion (Zero Frozen Stills)**
   - *Principle:* Even when narration describes stillness or shock, completely frozen frames read as technical glitches and trigger viewer drop-off.
   - *Application:* Choreograph subtle living motion in every scene—breathing, blinking, eye darts, hand tremors, drifting rain/dust, flickering practical lights, or slow motivated camera drift.

2. **Controlled Information Drip (Never Spoil Reveals Early)**
   - *Principle:* If the camera exposes a visual twist (a date, a name, a face, or an object) seconds before the narrator delivers it, the audience reads ahead and the narrative punch lands flat.
   - *Application:* Explicitly specify how the camera crops, angles, shadows, or glares out spoiler details until the exact beat the narrator reveals them, then use a motivated camera move (tilt, pan, rack-focus, or tilt of the prop) to unveil it on cue.

3. **Strict Narrative-Fact Consistency**
   - *Principle:* Viewers in mystery/thriller formats scrutinize visual details; any prop, HUD label, or shot that contradicts spoken narration breaks immersion.
   - *Application:* Never storyboard visual elements that contradict the script (e.g., do not depict surveillance footage if the script states none existed; do not place future props in present-day scenes; do not let prop states bleed across flashbacks/premonitions).

4. **Continuity Seeding & Earned Payoffs**
   - *Principle:* Clues and props feel far more satisfying—and encourage rewatching and comments—when planted subtly in earlier establishing shots before they become plot-critical.
   - *Application:* Stage key props naturally in the background during early scenes, keeping their exact room position intact until the payoff shot.

5. **Visual Pattern Interrupts & Shot-Size Variety**
   - *Principle:* Long-form stories in contained locations suffer from visual fatigue if consecutive scenes repeat the same angle or shot size.
   - *Application:* Shift visual scale every 1–2 scenes (Wide → Medium → Over-the-Shoulder → Macro Insert → Silhouette → Stylized 2D Graphic/Memory Overlay). Every 15–25 seconds, introduce a distinct visual gear shift—especially during exposition or mental deductions—to reset viewer attention.

6. **Cold-Open Scroll-Stop & Ending Engagement**
   - *Principle:* Viewers decide within the first 5–15 seconds whether to stay, and the final 15 seconds drive comments and next-video clicks.
   - *Application:* Open with immediate visual clarity, high contrast, and fast intrigue that echoes the thumbnail's promise. Close with a resonant visual hook and clean negative space for viewer-theory prompts and platform End Screen elements.

7. **Mobile-First Visual Readability**
   - *Principle:* Most viewers watch on phones at moderate brightness; pitch-black exteriors or microscopic text lose the audience.
   - *Application:* Always specify motivated rim lights, wet-surface reflections, or practical light pools in dark scenes so silhouettes and key props read unmistakably.

8. **Silence as a Tension Multiplier**
   - *Principle:* Constant wall-to-wall music numbs emotional impact; a sudden 1–2 second dropout into near-silence right before or on a major twist forces the viewer's brain to snap to attention.
   - *Application:* Explicitly mark hard BGM/ambience dropouts on peak narrative reveals, followed by controlled re-entry.

---

## Validation Checklist Before Finishing

- Every sentence from `script.md` is covered in order with exact timestamps from `timing_words.csv` (no gaps or missing lines).
- No scene spans more than 2 full sentences unless grouping ultra-short fragments.
- Every scene contains all 7 fields and distinct visual/character movement.
- No visual reveal appears before its spoken narration beat.
- Character wardrobe, facial traits, hero props, and room geography remain 100% consistent from Scene 1 to the final fade.
