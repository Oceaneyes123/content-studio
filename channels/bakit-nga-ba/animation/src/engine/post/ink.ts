import type * as THREE from "three";
export { InkPass, NOINK, noInkFallback, type InkOptions } from "../../shared/ink";

/** Layer for hero 3D props that get crisp contour outlines in InkPass. */
export const HERO_INK = 4;

export function markHeroInk(root: THREE.Object3D): void {
  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.layers.enable(HERO_INK);
    }
  });
}
