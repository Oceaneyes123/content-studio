import * as THREE from "three";
import { Batch } from "../materials/batch";
import {
  texWoodPlanks,
  texWallpaper,
  texCheckerTile,
  texPlaster,
} from "../materials/paint";
import { makeToonMaterial } from "../lighting/shade";
import { PracticalLightSample } from "../lighting/CardMaterial";
import { makeLightConeMesh } from "../fx/fxKit";
import { HERO_INK } from "../post/ink";

export interface InteriorRoomOptions {
  width?: number;
  depth?: number;
  height?: number;
  origin?: [number, number, number];
  floorStyle?: "wood" | "checker";
  wallColor?: string;
  dadoColor?: string;
  hasBackWindow?: boolean;
  hasLeftDoorway?: boolean;
  pendantLampPos?: [number, number, number];
  pendantColor?: string;
  pendantIntensity?: number;
}

/**
 * Builds a handcrafted 3-wall stage-box 3D interior room with:
 *  - Wood plank or checkered parlor floor with ground-contact AO
 *  - Wainscot dado rail + patterned wallpaper upper walls
 *  - Boolean window opening (with mullions & night/dusk backdrop) + ceiling beams
 *  - Overhead pendant lamp casting a real quantized PointLight pool + volumetric glow cone
 */
export function buildInteriorRoom(
  parent: THREE.Group,
  practicals: PracticalLightSample[],
  opts: InteriorRoomOptions = {}
): { batch: Batch; lampSocket: THREE.Object3D } {
  const W = opts.width ?? 10.5;
  const D = opts.depth ?? 8.5;
  const H = opts.height ?? 5.2;
  const [ox, oy, oz] = opts.origin ?? [0, 0, 0];

  const roomGroup = new THREE.Group();
  roomGroup.position.set(ox, oy, oz);
  parent.add(roomGroup);

  const batch = new Batch();

  const floorTex =
    opts.floorStyle === "checker"
      ? texCheckerTile("#efe5d2", "#5d4c73", 4, 4)
      : texWoodPlanks("#8c5832", 3, 3, 311);
  const floorMat = makeToonMaterial({ map: floorTex, blotch: 0.05 });

  const dadoMat = makeToonMaterial({
    map: texWoodPlanks(opts.dadoColor ?? "#6b4226", 4, 1, 322, true),
    blotch: 0.05,
  });
  const wallMat = makeToonMaterial({
    map: texWallpaper(opts.wallColor ?? "#d9c29c", "#c8ad84", 4, 1, 512),
    blotch: 0.06,
  });
  const trimMat = makeToonMaterial({ color: "#4d2e1b", blotch: 0.04 });
  const ceilingMat = makeToonMaterial({ map: texPlaster("#5c4438", 2, 2), blotch: 0.05 });

  // 1. Floor slab
  batch.box(floorMat, W, 0.24, D, 0, -0.12, 0, 0, 0, { uvMode: "preserve" });

  // 2. Back wall (at z = -D/2) with optional window cutout!
  const backZ = -D / 2;
  const dadoH = 1.35;
  batch.box(dadoMat, W, dadoH, 0.24, 0, dadoH / 2, backZ, 0, 0, {
    ao: { groundY: 0, height: 0.55, min: 0.76 },
  });
  batch.box(trimMat, W + 0.06, 0.1, 0.3, 0, dadoH, backZ);

  if (opts.hasBackWindow) {
    // Window from x = [1.4, 3.8], y = [1.75, 3.75]
    const wx0 = 1.3;
    const wx1 = 3.7;
    const wy0 = 1.75;
    const wy1 = 3.75;
    const leftSpan = wx0 - -W / 2;
    const rightSpan = W / 2 - wx1;
    batch.box(wallMat, leftSpan, H - dadoH, 0.22, -W / 2 + leftSpan / 2, dadoH + (H - dadoH) / 2, backZ);
    batch.box(wallMat, rightSpan, H - dadoH, 0.22, wx1 + rightSpan / 2, dadoH + (H - dadoH) / 2, backZ);
    batch.box(wallMat, wx1 - wx0, wy0 - dadoH, 0.22, (wx0 + wx1) / 2, dadoH + (wy0 - dadoH) / 2, backZ);
    batch.box(wallMat, wx1 - wx0, H - wy1, 0.22, (wx0 + wx1) / 2, wy1 + (H - wy1) / 2, backZ);

    // Window frame & mullions
    const wCx = (wx0 + wx1) / 2;
    const wCy = (wy0 + wy1) / 2;
    const wW = wx1 - wx0;
    const wH = wy1 - wy0;
    batch.box(trimMat, wW + 0.24, 0.14, 0.34, wCx, wy0 - 0.04, backZ + 0.04);
    batch.box(trimMat, wW + 0.2, 0.12, 0.3, wCx, wy1 + 0.04, backZ);
    batch.box(trimMat, 0.12, wH, 0.3, wx0, wCy, backZ);
    batch.box(trimMat, 0.12, wH, 0.3, wx1, wCy, backZ);
    batch.box(trimMat, 0.07, wH, 0.26, wCx, wCy, backZ);
    batch.box(trimMat, wW, 0.07, 0.26, wCx, wCy, backZ);

    // Dusk/night glowing sky pane outside window
    const paneMat = new THREE.MeshBasicMaterial({ color: "#3d2f6b" });
    paneMat.userData.noBatch = true;
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(wW + 0.6, wH + 0.6), paneMat);
    pane.position.set(wCx, wCy, backZ - 0.35);
    roomGroup.add(pane);
  } else {
    batch.box(wallMat, W, H - dadoH, 0.22, 0, dadoH + (H - dadoH) / 2, backZ);
  }

  // 3. Left & Right side walls
  for (const side of [-1, 1]) {
    const sx = (side * W) / 2;
    batch.box(dadoMat, 0.24, dadoH, D, sx, dadoH / 2, 0, 0, 0, {
      ao: { groundY: 0, height: 0.55, min: 0.76 },
    });
    batch.box(trimMat, 0.3, 0.1, D, sx, dadoH, 0);
    batch.box(wallMat, 0.22, H - dadoH, D, sx, dadoH + (H - dadoH) / 2, 0);
    // Corner timber pillar
    batch.box(trimMat, 0.28, H, 0.28, sx, H / 2, backZ);
  }

  // 4. Ceiling rafters (castShadow=false on high ceiling slab so top light isn't blocked if needed)
  for (let z = -D / 2 + 0.8; z <= D / 2 - 0.4; z += 1.85) {
    batch.box(trimMat, W, 0.22, 0.2, 0, H - 0.12, z);
  }
  const ceilSlab = new THREE.Mesh(new THREE.BoxGeometry(W + 0.4, 0.2, D + 0.4), ceilingMat);
  ceilSlab.position.set(0, H + 0.1, 0);
  ceilSlab.castShadow = false;
  ceilSlab.receiveShadow = false;
  roomGroup.add(ceilSlab);

  // 5. Practical Hanging Pendant Lamp + Warm PointLight Pool + Soft Volumetric Cone!
  const [lx, ly, lz] = opts.pendantLampPos ?? [0, 3.65, 0.2];
  const cordLen = Math.max(0.2, H - ly);
  batch.cyl(trimMat, 0.025, 0.025, cordLen, lx, ly + cordLen / 2, lz, 8);

  const shadeMat = makeToonMaterial({ color: "#2d5a4c", blotch: 0.04 });
  const shadeMesh = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.28, 16, 1, true), shadeMat);
  shadeMesh.position.set(lx, ly, lz);
  shadeMesh.layers.enable(HERO_INK);
  roomGroup.add(shadeMesh);

  const bulbColor = opts.pendantColor ?? "#ffd480";
  const bulbMat = new THREE.MeshBasicMaterial({ color: "#fff5d6" });
  const bulbMesh = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), bulbMat);
  bulbMesh.position.set(lx, ly - 0.1, lz);
  roomGroup.add(bulbMesh);

  const pointLight = new THREE.PointLight(bulbColor, opts.pendantIntensity ?? 3.2, 12.5, 1.4);
  pointLight.position.set(lx, ly - 0.22, lz);
  pointLight.castShadow = true;
  pointLight.shadow.mapSize.set(1024, 1024);
  pointLight.shadow.bias = -0.001;
  roomGroup.add(pointLight);

  const cone = makeLightConeMesh(0.32, 2.35, ly - 0.05, bulbColor, 0.11);
  cone.position.set(lx, ly - 0.08, lz);
  roomGroup.add(cone);

  const lampSocket = new THREE.Object3D();
  lampSocket.position.set(ox + lx, oy + ly - 0.2, oz + lz);
  parent.add(lampSocket);

  practicals.push({
    pos: new THREE.Vector3(ox + lx, oy + ly - 0.25, oz + lz),
    color: new THREE.Color(bulbColor),
    intensity: 2.2,
    distance: 9.5,
  });

  return { batch, lampSocket };
}
