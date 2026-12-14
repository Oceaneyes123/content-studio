# Unwritten Stories performance studies

The librarian uses the [approved identity](../visual-identity/v1/README.md) as a design target. This is an isolated Three.js motion stage. The test actor, second costume and plain sets are study assets. They do not replace existing characters. No audio or finished set dressing is included.

## Reproduce

From channels/unwritten-stories with the locked npm dependencies installed, run npm test. The capture tools require Python, Playwright Chromium and FFmpeg. The review assembly also uses OpenCV and NumPy.

    python performance/capture.py still
    python performance/capture.py movie
    python performance/review.py

Append one or more study IDs after still or movie for a targeted run. Review assembly reads all nine movies. Files go to productions/unwritten-stories/performance-tests. Each study lasts five seconds at 30 fps. The HTML is a seekable capture surface. Serve the channel directory locally, open performance/ and call draw('book',2.5) to inspect an individual pose.

## Playback map

| Start | ID | Inspect |
|---|---|---|
| 00 | face | Blink, lateral fixation before head, narrowing, recoil and hold |
| 05 | walk | Turn, support transfer, counter-swing and final closed step |
| 10 | seat | Forward lean, seat unloading, feet during return |
| 15 | press | Index extension, approach and depressed key at local 1.86–2.46 |
| 20 | drawer | Grip before translation, return and release |
| 25 | door | Hand follows rotating lever socket, wrist follows panel |
| 30 | book | Opposed support under page block during lift and yaw |
| 35 | pass | Single prop, both holders at local 2.04–2.43, receiver leaves last |
| 40 | duo | Staggered looks, word envelopes, listener reaction and synthetic viseme cues |

## Integration

Use shared/performance.js from an episode-specific rig. Units are metres, radians and seconds. The actor faces +Z and Y is up. Evaluate root, weight, body, head and facial layers first. The pose method resolves limbs last against world points and quaternions. Targets must be within the rigid two-link reach. Keep scales at unity above the joints. For an attached prop compute sockets after applying its absolute transform and give the solver an elbow pole away from the body. Parent the prop once. During transfer use one prop path and overlapping world-space grips. For sliding and rotating constraints see tests.js. Dimensions and offsets are specific to this hand and prop geometry.

expressionAt takes blink centers, word windows or explicit jaw and round values per viseme. Verified visemes override word-energy fallback. Synthetic cues in duo demonstrate timing only. The separate acting.js helper supports the older rig. Its lid now expands while descending.

stride returns support status and foot poses for a straight path. Choose cautious, walk, hurried, exhausted or frightened for different stride length, period and lift. Use footprint for authored landing points. Set the support orientation explicitly during a turn. Tune pelvis height for the rig's leg lengths and reject unreachable contacts.

## Evidence and limits

Capture checks limb endpoint errors over 151 timeline samples per study and repeats a rendered seek at 2 seconds after seeking back to 0.61. The 1 mm thresholds cover the index pad against the switch, underside support heights on the book and palm depth against the handles during their respective intervals. These are geometric proxies. Verify lateral overlap, finger pressure, clothing, penetrations and perceived weight visually. Node tests cover planted support across all five presets, blink coverage, timing precedence and grip retention through torso movement. The labeled reel uses the encoded standalone clips. Inspect the standalone clips for the unobstructed picture.
