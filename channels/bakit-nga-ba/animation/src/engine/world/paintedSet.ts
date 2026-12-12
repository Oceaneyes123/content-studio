import * as THREE from "three";
import { Batch } from "../materials/batch";
import { makeToonMaterial } from "../lighting/shade";
import { texAsphalt, texBrushedMetal, texCheckerTile, texPlaster, texWoodPlanks } from "../materials/paint";

const finishes = {
  oak: () => texWoodPlanks("#bc845b", 1, 1),
  timber: () => texWoodPlanks("#765245", 1, 1, 305, true),
  steel: () => texBrushedMetal("#95a2ad"),
  plaster: () => texPlaster("#f4e5ca", 1, 1),
  mint: () => texPlaster("#c1d6cc", 1, 1),
  tile: () => texCheckerTile("#bfd6cb", "#d6e0cf", 1, 1),
  asphalt: () => texAsphalt(),
};

// The root imports every episode. Allocate canvases only for sets actually built.
const pendingMaps = new WeakMap<THREE.MeshToonMaterial, () => THREE.CanvasTexture>();
export function paintedFinish(name: keyof typeof finishes, repeatMeters: number) {
  const mat = makeToonMaterial({ blotch: .035 });
  pendingMaps.set(mat, finishes[name]);
  mat.userData.repeatMeters = repeatMeters;
  return mat;
}

// Direct children only. Keep animated objects in separate groups.
export function batchScenery(parent: THREE.Group) {
  const batch = new Batch();
  for (const child of [...parent.children]) {
    if (!(child instanceof THREE.Mesh) || Array.isArray(child.material)) continue;
    child.updateMatrix();
    const createMap = pendingMaps.get(child.material);
    if (createMap) {
      child.material.map = createMap();
      child.material.needsUpdate = true;
      pendingMaps.delete(child.material);
    }
    const tile = child.material.userData.repeatMeters;
    batch.add(child.geometry, child.material, {
      tr: geo => geo.applyMatrix4(child.matrix),
      tile,
      ao: tile && child.position.y > .06 ? {height: .38, min: .74} : false,
    });
    parent.remove(child);
  }
  batch.flush(parent);
}

// Feathered, depth-tested contact patch without extra shadow lights.
export function contactShade(parent: THREE.Group, x: number, y: number, z: number, width: number, depth: number) {
  const geometry = new THREE.PlaneGeometry(width, depth, 12, 12);
  const uv = geometry.attributes.uv;
  const colors = [];
  for (let i = 0; i < uv.count; i++) {
    const d = Math.hypot(uv.getX(i) - .5, uv.getY(i) - .5);
    colors.push(1, 1, 1, .37 * (1 - THREE.MathUtils.smoothstep(d, .12, .5)));
  }
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 4));
  const shade = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    color: "#30263a", vertexColors: true, transparent: true, depthWrite: false,
  }));
  shade.rotation.x = -Math.PI / 2;
  shade.position.set(x, y + .002, z);
  parent.add(shade);
}

// Shared alpha falloff for a cluster. Animate sprite size from absolute frame time.
export function steamWisps(parent: THREE.Group, count: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  const haze = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  haze.addColorStop(0, "rgba(255,255,255,.28)");
  haze.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, 64, 64);
  const mat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), depthWrite: false });
  return Array.from({length: count}, () => {
    const puff = new THREE.Sprite(mat);
    parent.add(puff);
    return puff;
  });
}
