# What the engine can show

Check the actual renderer before relying on a feature. Start in animation/src/engine. Use the smallest supported solution.

| Need | Use | Verify |
|---|---|---|
| Distinct cast | Vary build, silhouette, color, apron, barong or glasses. | Compare rendered cast. Several hair names share a shape. |
| Custom art | Inspect character/registry.ts and character/rig.ts together. Custom 2D held props use getCustomProp2D. | The reviewed rig does not call the custom hair, hat or outfit getters. Registration alone cannot prove visibility. |
| Turn or walk | Use waypoints and performance on the actor. | Check cuts near profile changes. Four principal views plus front offsets do not provide eight complete drawings. |
| Sit or dip | Set kneeBend to a start and end amount from 0 to 1 over actionSec. Carry the end value into the following beat. | Check planted soles and match hip height to the seat. |
| Reach across depth | Enable fitSockets on the actor track for camera-projected grip targets. | Watch contact from approach through release. Arm length still limits reach. |
| Point or hold | Use point for a pointing silhouette. Bind hand sockets to the prop. | Grip and open can look like mitts. Inspect finger direction and contact throughout. |
| Crank, write or tape | Animate the mechanism and its socket explicitly. | Check motion in choreo/timeline.ts. A gesture name alone may do nothing. |
| Dialogue | Direct mouth poses for actual speakers. | No automatic phoneme sync in this path. Leave narration separate. |
| Framing | Mark the important points and supply known obstacle boxes. | Look for jumps and inspect platform overlays. Automatic corrections have limits. |

## Engine change checklist

1. Reproduce the failure on a small scene. Keep a matching frame number for comparison.
2. Trace the authoring field through the timeline, rig and visible output. Update the cache key when adding visible pose properties.
3. Run the affected checks in the animation project.

```sh
npm run test:camera
npm run benchmark
```

The camera test uses fixture timing. The benchmark renders one independent scene. For visual comparisons follow the [benchmark instructions](../../../animation/benchmarks/README.md). Also render the affected episode when its assets exist. Identify untested cases explicitly.
