# Unwritten Stories characters

Use the Room 404 low-poly design by default. The rig includes a skinned body, faceted head, fingers, footwear and limb solving. Keep a single Three.js instance for the scene and CCDIKSolver. Install channel dependencies with npm ci and run npm test.

From productions/unwritten-stories/<episode>/<animation>/worlds.js

```js
import { createLowPolyActor } from "../../../../channels/unwritten-stories/characters/lowpoly-cast.js";

const clerk = createLowPolyActor(scene, "staff", 0, 0, 0, {
  appearance: { jacket: 0x354358 },
  performanceAt: (t) => ({ alarm: t >= 12 && t < 13 ? 0.5 : 0 }),
});
clerk.pose(seconds, { words, gaze: 0.2, targets: [handleWorld, undefined] });
```

Choose guard, staff, mom, dad or ben as a starting silhouette. Customize proportions, hair and wardrobe through the [preset fields](presets.js). Keep appearance overrides local to each actor. Add a shared preset only for a reusable design. The factory defaults to staff and rejects unknown names.

Evaluate pose at absolute seconds. Use timed words for speech, walk for distance, height for hip height and two world-space footTargets for authored steps. Supply both planted and moving ankle positions when using footTargets. Match hand targets to the arm array and evaluate after moving the root and props.

Return shock, alarm, relief, extraBlink, turn, headTurn and lookUp from performanceAt(seconds, kind) as needed. Omitted channels default to zero. Keep every story beat and set coordinate in the episode. For new episodes, approve a turnaround and an in-scene performance sample before blocking.

The approved Room 404 build uses animation-03/worlds.js for reactions and choreography.js for stair positions. Its build.ps1 bundles Three.js addons for the offline preview and HyperFrames. Check the preview, captured frames, contacts, captions and reverse seeks after changes.
