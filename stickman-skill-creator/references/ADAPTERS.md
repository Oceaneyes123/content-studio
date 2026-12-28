# Engine-Agnostic Three.js Core & Render Adapters

Every 3D stickman skill produced in `stickman-skill-creator/` MUST separate **pure Three.js scene/rig logic** from the host renderer so the same character and shot code works in:
1. **Playwright Preview Harness** (fast local visual QA)
2. **HyperFrames** (HTML/Three.js + GSAP compositions)
3. **Remotion** (React / `@remotion/three` or canvas-backed frames)

## Core Module Contract

A stickman scene module exports:

```js
export function createScene({ THREE, width, height }) {
  // Build scene, camera, lights, environment, and FK stickman rig(s).
  // No requestAnimationFrame, no Date.now(), no unseeded Math.random().

  function renderAt(t, opts = {}) {
    // Deterministically pose all rigs, props, and camera for time `t` (seconds).
    // Optional `opts.cameraPreset`: 'shot' | 'front' | 'three-quarter' | 'side' | 'top'
  }

  return { scene, camera, renderAt, meta: { duration: 3.0, width, height } };
}
```

### Determinism Rules
- **Time in seconds (`t`)**: Never integrate velocity with `dt`; compute transforms as pure functions of `t`.
- **Seeded randomness**: If procedural noise/jitter is used, seed it explicitly (e.g., mulberry32) so frame `N` is byte-identical across runs.
- **Explicit disposal**: Expose `dispose()` if creating dynamic textures/geometries per shot.

## Adapter 1: HyperFrames

Mount the core module inside a HyperFrames composition and drive `renderAt(t)` from the paused GSAP master timeline or HyperFrames frame clock:

```js
import * as THREE from 'three';
import { createScene } from './stickman-scene.js';

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
const { scene, camera, renderAt } = createScene({ THREE, width: 1080, height: 1920 });

// Driven deterministically by HyperFrames / GSAP seek(t)
export function seekScene(t) {
  renderAt(t, { cameraPreset: 'shot' });
  renderer.render(scene, camera);
}
```

## Adapter 2: Remotion

Inside a Remotion component, convert `useCurrentFrame()` and `useVideoConfig().fps` into seconds `t = frame / fps` and call `renderAt(t)` inside `useEffect` / `useLayoutEffect` before `renderer.render(scene, camera)`:

```tsx
const frame = useCurrentFrame();
const { fps, width, height } = useVideoConfig();
const t = frame / fps;

useLayoutEffect(() => {
  rigRef.current?.renderAt(t, { cameraPreset: 'shot' });
  rendererRef.current?.render(sceneRef.current, cameraRef.current);
}, [t]);
```
