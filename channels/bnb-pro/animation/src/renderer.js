import * as THREE from 'three';

/**
 * Mount an engine-agnostic storybook-toon-stickman `createScene({ THREE, width, height, ... })`
 * onto a Remotion `<canvas>` with matched PBR ACES Filmic tone mapping and soft shadows.
 */
export function mountStorybookScene(canvas, createSceneFn, opts = {}) {
  const width = canvas.width || 720;
  const height = canvas.height || 1280;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  renderer.setSize(width, height, false);
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = opts.exposure ?? 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const rig = createSceneFn({ THREE, width, height, ...opts });

  return {
    rig,
    draw(seconds, drawOpts) {
      rig.renderAt(seconds, drawOpts);
      renderer.render(rig.scene, rig.camera);
    },
    dispose() {
      rig.dispose?.();
      renderer.dispose();
    },
  };
}
