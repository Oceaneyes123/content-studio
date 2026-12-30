# Unwritten Stories

Source project is [untold-stories](../../../untold-stories/). Use the shared [storytelling workflow](../../skills/scriptwriting/storytelling/README.md) for English scripts. Recent productions use `narrator_clean.wav` for the narrator and dedicated files for character voices. See the [voice catalog](../../voice/voice-profiles/README.md).

HyperFrames scene authoring belongs here or in the existing source project. Hand off the approved WAV, `timing.json`, and `timing.srt` after alignment review. The legacy batch tool and CSV used by older compositions remain in the source project.

Use [Unwritten Stories Storyboarding](skills/unwritten-stories-storyboarding/SKILL.md) for shot planning and [Unwritten Stories HyperFrames Animation](skills/unwritten-stories-hyperframes-animation/SKILL.md) for composition work.

## Production workflow

Use [`$unwritten-stories`](../../.agents/skills/unwritten-stories/SKILL.md) to start a story, resume an episode or check the next handoff.

Use the [six channel skills](../../skills/README.md) in sequence. Blueprint → approved SCRIPT.md → voice and pacing preview → approved master → reviewed timing.json and timing.srt → art bible → shot list → timed animatic → blocking and camera → lighting and acting polish → graphics and captions → mix → independent review → approved delivery. Keep each production under productions/unwritten-stories. New episodes default to 2nd-person `"What If"` stories staged in the **16:9 `urban-clay-diorama`** 3D style (`stickman-skill-creator/skills/urban-clay-diorama/`).

## Characters

Start with the [urban-clay-diorama 3D library](../../stickman-skill-creator/skills/urban-clay-diorama/SKILL.md) (`createUrbanClayCharacter`, `createUrbanClayEnvironment`, `evaluateExpressionTimeline`, `createHudCard`, `createHoloRing`) adapted to 16:9 widescreen. Legacy Room 404 low-poly rigs remain under [characters/README.md](characters/README.md) for older episodes only. Keep casting decisions, timing, blocking and prop coordinates in the episode. Check changes against a previously approved composition before adopting them across the channel.

## Shared checks

Run npm ci and npm test here with Node 24. Resolve Three.js and GSAP from this channel. Bundle the modules imported by each episode directly from this channel. Check local asset paths before preview and run HyperFrames check in the composition. The external legacy project is reference only.

Use shared/review.js from Node. Pass verifyTiming the timing object, original script and WAV paths, and half-open word ranges in playback order. For verifySample pass world-space point pairs with tolerances, forbidden Box3 pairs, prop IDs with expected and observed owners, reveal visibility and earliest seconds, and actual versus expected audio onsets with optional offsets. Supply measured text width to verifyCards. These checks need episode observations. They cannot infer contacts or visibility from a finished MP4.

Use shared/captions.js for phrase cards and external SRT. Pass protected word indices before grouping. Review flashes and breaks against the approved track. Camera path and targetPath accept Three.js curves. Supply duration, ease, targetDrift or explicit shakes as needed. Focus values need an episode depth pass. Use rigid unit-scale limbs for reach. Step targets need episode-specific leg solving.

Use shared/audio_cues.py with a list of unique id and time records in seconds. Keep multi-stem mix sources and audition the encoded result. Record observed defects and review gaps with the export.
