import * as THREE from "three";
import { Batch } from "../materials/batch";
import {
  texPlaster,
  texCobble,
  texWoodPlanks,
  texRoofTile,
} from "../materials/paint";
import { makeToonMaterial } from "../lighting/shade";
import { PracticalLightSample } from "../lighting/CardMaterial";

export interface HeritageHouseOptions {
  x: number;
  z: number;
  width?: number;
  depth?: number;
  groundH?: number;
  upperH?: number;
  yaw?: number;
  wallColor?: string;
  roofColor?: string;
  litWindows?: boolean;
}

/**
 * Adds a richly detailed two-story Bahay-na-Bato / Townhouse facade with:
 *  - Stone/cobble ground floor + timber corner pilasters
 *  - Slightly overhanging wood upper story with capiz-shell mullioned windows
 *  - Pitched terracotta/metal roof with eaves + warm window glow at dusk/night
 */
export function addHeritageHouse(
  batch: Batch,
  parent: THREE.Group,
  opts: HeritageHouseOptions
): void {
  const w = opts.width ?? 6.2;
  const d = opts.depth ?? 5.2;
  const h1 = opts.groundH ?? 2.8;
  const h2 = opts.upperH ?? 2.7;
  const yaw = opts.yaw ?? 0;

  const g = new THREE.Group();
  g.position.set(opts.x, 0, opts.z);
  g.rotation.y = yaw;

  const stoneMat = makeToonMaterial({ map: texCobble("#998d82", "#595048", 2, 1, 151), blotch: 0.07 });
  const upperMat = makeToonMaterial({
    map: texPlaster(opts.wallColor ?? "#ebd4b0", 2, 1, 241),
    blotch: 0.08,
  });
  const woodMat = makeToonMaterial({ map: texWoodPlanks("#6e4325", 2, 2, 331), blotch: 0.05 });
  const roofMat = makeToonMaterial({
    map: texRoofTile(opts.roofColor ?? "#b04b35", 3, 2, 611),
    blotch: 0.06,
  });
  const winGlowMat = makeToonMaterial({
    color: opts.litWindows ? "#ffda85" : "#89b0c9",
    emissive: opts.litWindows ? "#ffbe55" : "#000000",
    emissiveIntensity: opts.litWindows ? 0.65 : 0,
    blotch: 0.02,
  });

  const localBatch = new Batch();
  // Ground story
  localBatch.box(stoneMat, w, h1, d, 0, h1 / 2, 0, 0, 0, {
    ao: { groundY: 0, height: 0.65, min: 0.72 },
  });
  // Arched/framed wooden door
  localBatch.box(woodMat, 1.35, 2.15, 0.18, 0, 1.08, d / 2 + 0.05);
  // Moulding belt course
  localBatch.box(woodMat, w + 0.36, 0.22, d + 0.36, 0, h1, 0);

  // Overhanging upper story
  const uw = w + 0.28;
  const ud = d + 0.28;
  localBatch.box(upperMat, uw, h2, ud, 0, h1 + h2 / 2, 0);

  // Two capiz windows on front face
  for (const wx of [-uw * 0.26, uw * 0.26]) {
    const wy = h1 + h2 * 0.52;
    const wz = ud / 2 + 0.04;
    localBatch.box(winGlowMat, 1.25, 1.35, 0.08, wx, wy, wz);
    localBatch.box(woodMat, 1.42, 0.12, 0.16, wx, wy - 0.7, wz + 0.02);
    localBatch.box(woodMat, 1.42, 0.12, 0.16, wx, wy + 0.7, wz + 0.02);
    localBatch.box(woodMat, 0.1, 1.42, 0.14, wx - 0.64, wy, wz + 0.02);
    localBatch.box(woodMat, 0.1, 1.42, 0.14, wx + 0.64, wy, wz + 0.02);
    localBatch.box(woodMat, 0.06, 1.35, 0.12, wx, wy, wz + 0.02);
    localBatch.box(woodMat, 1.25, 0.06, 0.12, wx, wy, wz + 0.02);
  }

  // Pitched prism roof with eaves
  const roofY = h1 + h2;
  const roofH = 1.65;
  const rw = uw + 0.55;
  const rd = ud + 0.55;
  const shape = new THREE.Shape();
  shape.moveTo(-rw / 2, 0);
  shape.lineTo(rw / 2, 0);
  shape.lineTo(0, roofH);
  shape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(shape, { depth: rd, bevelEnabled: false });
  roofGeo.translate(0, roofY, -rd / 2);
  localBatch.add(roofGeo, roofMat, { uvMode: "world", tile: 2.2 });

  g.updateMatrixWorld(true);
  const tempHolder = new THREE.Group();
  localBatch.flush(tempHolder);
  batch.addObject(tempHolder, g.matrixWorld);
}

/**
 * Adds swaying fiesta banderitas (bunting flags) strung along a catenary curve between two 3D points!
 * Automatically animated by WIND.uWindTime via makeToonMaterial({ windAmp }).
 */
export function addSwayingBanderitas(
  parent: THREE.Group,
  p0: [number, number, number],
  p1: [number, number, number],
  sag = 0.55,
  colors = ["#f25c54", "#ffd166", "#06d6a0", "#4ea8de", "#b56576"]
): void {
  const ropeMat = makeToonMaterial({ color: "#2b2129", windAmp: 0.06, windHeight: 3.0 });
  const v0 = new THREE.Vector3(...p0);
  const v1 = new THREE.Vector3(...p1);
  const mid = v0.clone().add(v1).multiplyScalar(0.5);
  mid.y -= sag;

  const curve = new THREE.QuadraticBezierCurve3(v0, mid, v1);
  const tube = new THREE.TubeGeometry(curve, 18, 0.022, 6, false);
  const ropeMesh = new THREE.Mesh(tube, ropeMat);
  parent.add(ropeMesh);

  const mats = colors.map((c) =>
    makeToonMaterial({ color: c, side: THREE.DoubleSide, windAmp: 0.09, windHeight: 2.8, blotch: 0.03 })
  );

  const span = v0.distanceTo(v1);
  const count = Math.max(5, Math.floor(span * 2.1));
  const flagShape = new THREE.Shape();
  flagShape.moveTo(-0.16, 0);
  flagShape.lineTo(0.16, 0);
  flagShape.lineTo(0, -0.36);
  flagShape.closePath();
  const flagGeo = new THREE.ShapeGeometry(flagShape);

  const yaw = Math.atan2(v1.z - v0.z, v1.x - v0.x);
  const buckets: THREE.Vector3[][] = mats.map(() => []);
  for (let i = 1; i < count; i++) {
    buckets[i % mats.length].push(curve.getPoint(i / count));
  }
  const grp = new THREE.Group();
  const dummy = new THREE.Object3D();
  buckets.forEach((pts, cIdx) => {
    if (pts.length === 0) return;
    const inst = new THREE.InstancedMesh(flagGeo, mats[cIdx], pts.length);
    inst.castShadow = true;
    pts.forEach((pt, j) => {
      dummy.position.copy(pt);
      dummy.rotation.set(0, -yaw, 0);
      dummy.updateMatrix();
      inst.setMatrixAt(j, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    grp.add(inst);
  });
  parent.add(grp);
}

/**
 * Adds a stylized tropical acacia/palm tree with wind-swaying canopy clusters.
 */
export function addStylizedTree(
  batch: Batch,
  parent: THREE.Group,
  x: number,
  z: number,
  scale = 1.0,
  canopyColor = "#4e944f"
): void {
  const trunkMat = makeToonMaterial({ map: texWoodPlanks("#6e472b", 1, 2, 399, true), blotch: 0.06 });
  const leafMat = makeToonMaterial({
    color: canopyColor,
    windAmp: 0.08 * scale,
    windHeight: 3.5 * scale,
    blotch: 0.09,
  });

  batch.cyl(trunkMat, 0.16 * scale, 0.25 * scale, 3.1 * scale, x, 1.55 * scale, z, 8, 0, 0.04, 0, {
    ao: { groundY: 0, height: 0.5, min: 0.75 },
  });

  const canopy = new THREE.Group();
  canopy.position.set(x, 3.2 * scale, z);
  const puffs: [number, number, number, number][] = [
    [0, 0.35, 0, 1.25],
    [-0.75, 0.05, 0.3, 0.92],
    [0.78, 0.1, -0.25, 0.95],
    [0.15, -0.1, 0.72, 0.85],
    [-0.2, 0.15, -0.7, 0.88],
  ];
  for (const [px, py, pz, r] of puffs) {
    const sph = new THREE.Mesh(new THREE.IcosahedronGeometry(r * scale, 2), leafMat);
    sph.position.set(px * scale, py * scale, pz * scale);
    sph.scale.set(1.1, 0.82, 1.05);
    sph.castShadow = true;
    sph.receiveShadow = true;
    canopy.add(sph);
  }
  parent.add(canopy);
}

/**
 * Adds a cast-iron town plaza lamppost with an active warm PointLight!
 */
export function addStreetLamp(
  batch: Batch,
  parent: THREE.Group,
  practicals: PracticalLightSample[],
  x: number,
  z: number,
  lit = true
): void {
  const ironMat = makeToonMaterial({ color: "#272936", blotch: 0.04 });
  batch.cyl(ironMat, 0.08, 0.14, 3.6, x, 1.8, z, 8);
  batch.box(ironMat, 0.44, 0.08, 0.44, x, 3.62, z);

  const lanternMat = new THREE.MeshBasicMaterial({
    color: lit ? "#ffe599" : "#b8c7d4",
  });
  const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.32), lanternMat);
  lantern.position.set(x, 3.86, z);
  parent.add(lantern);
  batch.cone(ironMat, 0.28, 0.22, x, 4.18, z, 4);

  if (lit) {
    const pt = new THREE.PointLight("#ffbe66", 1.8, 10, 1.6);
    pt.position.set(x, 3.7, z);
    parent.add(pt);
    practicals.push({
      pos: new THREE.Vector3(x, 3.6, z),
      color: new THREE.Color("#ffbe66"),
      intensity: 1.4,
      distance: 8.5,
    });
  }
}
