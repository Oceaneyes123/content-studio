import * as T from "three";
import { buildInteriorRoom, makeToonMaterial, type StageSetHandle } from "../../engine";
import { cue } from "./PLAN";

const toon = (color: string) => makeToonMaterial({ color, blotch: 0.04 });
const ink = toon("#2f233c");
const chalk = toon("#fff6e3");
const stone = toon("#c8b8ae");
const sand = toon("#dfc095");
const wood = toon("#9e6854");
const asphalt = toon("#5e647a");
const sidewalk = toon("#cfc6bc");
const pane = toon("#39557a");
const skyGlass = toon("#86bcd8");
const jbRed = toon("#d91e36");
const mcRed = toon("#c81d25");
const mcDark = toon("#4a3430");
const gold = toon("#ffcb05");
const mint = toon("#78c2a4");
const blue = toon("#3c64a8");
const treeGreen = toon("#589c62");
const trunk = toon("#7c5342");

const cube = new T.BoxGeometry();
const cylinder = new T.CylinderGeometry(1, 1, 1, 18);
const sphere = new T.SphereGeometry(1, 16, 12);
const ease = (t: number, a: number, b: number) => T.MathUtils.smootherstep(t, a, b);

export type BrandImages = {
  jollibeeLogo: HTMLImageElement;
  jollibeeWordmark: HTMLImageElement;
  mcdonaldsArches: HTMLImageElement;
};

type Signs = {
  jollibeeFascia: T.Material;
  jollibeePylon: T.Material;
  mcdonaldsFascia: T.Material;
  mcdonaldsPylon: T.Material;
};

function stage(id: string): StageSetHandle {
  return { id, group: new T.Group(), sockets: {}, practicals: [] };
}

function group(parent: T.Group, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

function shape(
  parent: T.Group,
  geometry: T.BufferGeometry,
  mat: T.Material,
  w: number,
  h: number,
  d: number,
  x = 0,
  y = 0,
  z = 0,
) {
  const mesh = new T.Mesh(geometry, mat);
  mesh.position.set(x, y, z);
  mesh.scale.set(w, h, d);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

const box = (g: T.Group, m: T.Material, w: number, h: number, d: number, x = 0, y = 0, z = 0) =>
  shape(g, cube, m, w, h, d, x, y, z);
const cyl = (g: T.Group, m: T.Material, r: number, h: number, x = 0, y = 0, z = 0) =>
  shape(g, cylinder, m, r, h, r, x, y, z);
const ball = (g: T.Group, m: T.Material, w: number, h: number, d: number, x = 0, y = 0, z = 0) =>
  shape(g, sphere, m, w, h, d, x, y, z);

function signMaterial(canvas: HTMLCanvasElement) {
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  return new T.MeshBasicMaterial({ map: texture, toneMapped: false });
}

function signFace(g: T.Group, mat: T.Material, w: number, h: number, x: number, y: number, z: number) {
  const face = new T.Mesh(new T.PlaneGeometry(w, h), mat);
  face.position.set(x, y, z);
  g.add(face);
  return face;
}

function makeJollibeeFascia(logo: HTMLImageElement, wordmark: HTMLImageElement) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#e5173f";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#fff8eb";
  ctx.fillRect(14, 14, canvas.width - 28, canvas.height - 28);
  const logoH = 196;
  const logoW = logoH * (logo.naturalWidth / Math.max(1, logo.naturalHeight));
  ctx.drawImage(logo, 52, (canvas.height - logoH) / 2, logoW, logoH);
  const wmW = 620;
  const wmH = wmW * (wordmark.naturalHeight / Math.max(1, wordmark.naturalWidth));
  ctx.drawImage(wordmark, 310, (canvas.height - wmH) / 2, wmW, wmH);
  return signMaterial(canvas);
}

function makeSquareSign(logo: HTMLImageElement, bg: string, padRatio = 0.14) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);
  const maxDim = 512 * (1 - padRatio * 2);
  const aspect = logo.naturalWidth / Math.max(1, logo.naturalHeight);
  const w = aspect >= 1 ? maxDim : maxDim * aspect;
  const h = aspect >= 1 ? maxDim / aspect : maxDim;
  ctx.drawImage(logo, (512 - w) / 2, (512 - h) / 2, w, h);
  return signMaterial(canvas);
}

function makeMcDonaldsFascia(arches: HTMLImageElement) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#c81d25";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#ffcb05";
  ctx.fillRect(0, canvas.height - 22, canvas.width, 22);
  const archH = 178;
  const archW = archH * (arches.naturalWidth / Math.max(1, arches.naturalHeight));
  ctx.drawImage(arches, 64, (canvas.height - 22 - archH) / 2 + 4, archW, archH);
  ctx.fillStyle = "#fff8eb";
  ctx.font = "900 108px 'Arial Black', Arial, sans-serif";
  ctx.textBaseline = "middle";
  ctx.fillText("McDonald's", 310, 124);
  return signMaterial(canvas);
}

function makeMapCanvas() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#f2eadc";
  ctx.fillRect(0, 0, 1024, 1024);
  // City blocks
  ctx.fillStyle = "#dfd5c5";
  for (let gx = 60; gx < 960; gx += 180) {
    for (let gy = 60; gy < 960; gy += 180) {
      ctx.fillRect(gx, gy, 130, 130);
    }
  }
  // Main intersection roads
  ctx.fillStyle = "#6c7288";
  ctx.fillRect(0, 450, 1024, 110);
  ctx.fillRect(450, 0, 110, 1024);
  // Dashed lane lines
  ctx.strokeStyle = "#fff4d6";
  ctx.lineWidth = 6;
  ctx.setLineDash([28, 24]);
  ctx.beginPath();
  ctx.moveTo(0, 505); ctx.lineTo(1024, 505);
  ctx.moveTo(505, 0); ctx.lineTo(505, 1024);
  ctx.stroke();
  // Heat zone at main corner
  const grad = ctx.createRadialGradient(505, 505, 20, 505, 505, 240);
  grad.addColorStop(0, "rgba(229, 23, 63, 0.55)");
  grad.addColorStop(0.55, "rgba(255, 203, 5, 0.35)");
  grad.addColorStop(1, "rgba(255, 203, 5, 0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(505, 505, 240, 0, Math.PI * 2);
  ctx.fill();
  return signMaterial(canvas);
}

function buildStorefront(
  parent: T.Group,
  brand: "jollibee" | "mcdonalds",
  signs: Signs,
  x: number,
  y: number,
  z: number,
  scale = 1,
) {
  const shop = group(parent, x, y, z);
  shop.scale.setScalar(scale);
  const bodyMat = brand === "jollibee" ? chalk : mcDark;
  const trimMat = brand === "jollibee" ? jbRed : mcRed;
  const accentMat = brand === "jollibee" ? jbRed : gold;

  // Main building volume
  box(shop, bodyMat, 2.05, 2.55, 1.25, 0, 1.275, -0.62);
  // Roof cornice
  box(shop, trimMat, 2.16, 0.16, 1.36, 0, 2.60, -0.60);
  // Fascia header box + official sign face
  box(shop, trimMat, 2.08, 0.54, 0.30, 0, 2.20, 0.08);
  signFace(
    shop,
    brand === "jollibee" ? signs.jollibeeFascia : signs.mcdonaldsFascia,
    1.98,
    0.495,
    0,
    2.20,
    0.236,
  );
  // Wide storefront glass & mullions
  box(shop, pane, 1.78, 1.72, 0.06, 0, 0.90, -0.01);
  box(shop, stone, 1.90, 0.09, 0.52, 0, 0.045, 0.18);
  // Window mullions & warm interior glow
  for (const mx of [-0.88, -0.36, 0.36, 0.88]) {
    box(shop, chalk, 0.04, 1.70, 0.08, mx, 0.90, 0.02);
  }
  box(shop, chalk, 1.78, 0.04, 0.08, 0, 1.52, 0.02);
  // Glass double doors in center
  box(shop, skyGlass, 0.66, 1.48, 0.04, 0, 0.78, 0.04);
  box(shop, chalk, 0.03, 1.48, 0.06, 0, 0.78, 0.06);
  box(shop, accentMat, 0.025, 0.24, 0.04, -0.06, 0.78, 0.09);
  box(shop, accentMat, 0.025, 0.24, 0.04, 0.06, 0.78, 0.09);
  // Side awning / canopy stripe
  box(shop, accentMat, 1.92, 0.10, 0.42, 0, 1.80, 0.18);
  // Interior counter & warm menu board glow visible through glass
  box(shop, trimMat, 1.45, 0.68, 0.35, 0, 0.38, -0.42);
  box(shop, gold, 1.25, 0.28, 0.04, 0, 1.32, -0.58);
  return shop;
}

function buildPylon(
  parent: T.Group,
  brand: "jollibee" | "mcdonalds",
  signs: Signs,
  x: number,
  z: number,
) {
  const p = group(parent, x, 0, z);
  const poleMat = brand === "jollibee" ? chalk : mcDark;
  const frameMat = brand === "jollibee" ? jbRed : mcRed;
  box(p, stone, 0.34, 0.26, 0.34, 0, 0.13, 0);
  cyl(p, poleMat, 0.075, 3.35, 0, 1.80, 0);
  box(p, frameMat, 0.88, 0.88, 0.16, 0, 3.45, 0);
  signFace(
    p,
    brand === "jollibee" ? signs.jollibeePylon : signs.mcdonaldsPylon,
    0.78,
    0.78,
    0,
    3.45,
    0.085,
  );
  return p;
}

function buildTree(parent: T.Group, x: number, z: number, scale = 1) {
  const t = group(parent, x, 0, z);
  t.scale.setScalar(scale);
  cyl(t, trunk, 0.11, 1.45, 0, 0.72, 0);
  ball(t, treeGreen, 0.85, 0.95, 0.85, 0, 1.85, 0);
  ball(t, treeGreen, 0.65, 0.72, 0.65, -0.42, 1.62, 0.15);
  ball(t, treeGreen, 0.62, 0.70, 0.62, 0.44, 1.68, -0.10);
  return t;
}

function buildMiniStore(
  parent: T.Group,
  brand: "jollibee" | "mcdonalds",
  signs: Signs,
  x: number,
  y: number,
  z: number,
) {
  const m = group(parent, x, y, z);
  const body = brand === "jollibee" ? chalk : mcDark;
  const trim = brand === "jollibee" ? jbRed : mcRed;
  box(m, body, 0.44, 0.36, 0.34, 0, 0.18, 0);
  box(m, trim, 0.46, 0.10, 0.36, 0, 0.40, 0);
  box(m, pane, 0.32, 0.18, 0.03, 0, 0.11, 0.165);
  signFace(
    m,
    brand === "jollibee" ? signs.jollibeePylon : signs.mcdonaldsPylon,
    0.22,
    0.22,
    0,
    0.45,
    0.185,
  );
  return m;
}

function buildMiniPawn(parent: T.Group, mat: T.Material, x: number, y: number, z: number) {
  const p = group(parent, x, y, z);
  cyl(p, mat, 0.035, 0.10, 0, 0.05, 0);
  ball(p, sand, 0.04, 0.04, 0.04, 0, 0.125, 0);
  return p;
}

export function buildSets(images: BrandImages): StageSetHandle[] {
  const signs: Signs = {
    jollibeeFascia: makeJollibeeFascia(images.jollibeeLogo, images.jollibeeWordmark),
    jollibeePylon: makeSquareSign(images.jollibeeLogo, "#fff8eb", 0.10),
    mcdonaldsFascia: makeMcDonaldsFascia(images.mcdonaldsArches),
    mcdonaldsPylon: makeSquareSign(images.mcdonaldsArches, "#c81d25", 0.15),
  };

  // ── 1. CORNER SET (Main Philippine street corner) ────────────────────────
  const corner = stage("corner");
  // Ground: road + sidewalk
  box(corner.group, asphalt, 26, 0.20, 14, 0, -0.10, 4.2);
  box(corner.group, sidewalk, 26, 0.24, 10, 0, -0.08, -2.6);
  // Curb
  box(corner.group, stone, 26, 0.12, 0.20, 0, 0.04, 2.25);
  // Crosswalk stripes on the street
  for (let i = -4; i <= 4; i++) {
    box(corner.group, chalk, 0.42, 0.015, 1.35, i * 0.88, 0.008, 3.35);
  }
  // Background city buildings (muted) with cornices for skyline depth
  box(corner.group, stone, 3.2, 5.2, 2.5, -4.8, 2.6, -3.5);
  box(corner.group, chalk, 3.35, 0.18, 2.65, -4.8, 5.25, -3.5);
  box(corner.group, sand, 3.5, 4.4, 2.5, 4.9, 2.2, -3.6);
  box(corner.group, chalk, 3.65, 0.18, 2.65, 4.9, 4.45, -3.6);

  // Flush side-by-side storefronts (no awkward center gap!)
  buildStorefront(corner.group, "jollibee", signs, -1.04, 0, -0.50, 1);
  buildStorefront(corner.group, "mcdonalds", signs, 1.04, 0, -0.50, 1);
  // Shared party-wall pillar + sidewalk planter between storefronts
  box(corner.group, stone, 0.16, 2.55, 1.28, 0, 1.275, -0.50);
  box(corner.group, stone, 0.42, 0.26, 0.34, 0, 0.13, 0.22);
  ball(corner.group, treeGreen, 0.28, 0.26, 0.24, 0, 0.34, 0.22);
  // Pylons framed closer to the corner so both fit in vertical 9:16 shots
  buildPylon(corner.group, "jollibee", signs, -1.78, 0.48);
  buildPylon(corner.group, "mcdonalds", signs, 1.78, 0.48);
  buildTree(corner.group, -3.3, -0.7, 1.1);
  buildTree(corner.group, 3.3, -0.7, 1.05);

  // Extra background shoppers appearing during the "food destination" beat
  const destinationCrowd = group(corner.group, 0, 0, 0);
  const crowd1 = buildMiniPawn(destinationCrowd, blue, -1.55, 0, 1.45);
  crowd1.scale.setScalar(4.2);
  const crowd2 = buildMiniPawn(destinationCrowd, jbRed, 1.50, 0, 1.50);
  crowd2.scale.setScalar(4.0);

  corner.onTick = (t: number) => {
    const busy = ease(t, cue.destination - 0.1, cue.destination + 0.35);
    destinationCrowd.visible = busy > 0.05;
    destinationCrowd.position.y = (1 - busy) * -0.4;
  };

  // ── 2. BOARDROOM SET (Research & Budgets) ────────────────────────────────
  const boardroom = stage("boardroom");
  const { batch: roomBatch } = buildInteriorRoom(boardroom.group, boardroom.practicals, {
    width: 7.2,
    depth: 5.4,
    height: 3.4,
    wallColor: "#e6dfd3",
    dadoColor: "#5c7290",
    hasBackWindow: true,
    pendantIntensity: 0.72,
  });
  void roomBatch;
  // Conference table
  box(boardroom.group, wood, 2.40, 0.10, 1.30, 0, 0.85, 0);
  for (const lx of [-0.95, 0.95]) {
    for (const lz of [-0.48, 0.48]) {
      box(boardroom.group, ink, 0.09, 0.85, 0.09, lx, 0.425, lz);
    }
  }
  // Cash & coin stacks on left ("bilyon-bilyon")
  const coinStacks = group(boardroom.group, -0.78, 0.90, 0.12);
  const fallingStack = group(coinStacks, 0.16, 0, 0.04);
  for (let i = 0; i < 6; i++) {
    cyl(coinStacks, gold, 0.065, 0.028, -0.14, 0.014 + i * 0.032, -0.05);
    cyl(fallingStack, gold, 0.065, 0.028, 0, 0.014 + i * 0.032, 0);
  }
  // Green cash bundles
  box(coinStacks, mint, 0.22, 0.07, 0.11, -0.02, 0.035, 0.18);
  box(coinStacks, mint, 0.22, 0.07, 0.11, -0.01, 0.105, 0.17);

  // City foot-traffic map on center-right
  const mapGroup = group(boardroom.group, 0.15, 0.905, 0.02);
  box(mapGroup, chalk, 1.05, 0.02, 0.82, 0, 0.01, 0);
  const mapPlane = signFace(mapGroup, makeMapCanvas(), 0.98, 0.76, 0, 0.022, 0);
  mapPlane.rotation.x = -Math.PI / 2;

  // Hotspot pins on the map (sleek so intersection stays readable)
  const pinA = group(mapGroup, -0.14, 0.02, 0.04);
  cyl(pinA, jbRed, 0.018, 0.085, 0, 0.042, 0);
  ball(pinA, jbRed, 0.042, 0.042, 0.042, 0, 0.10, 0);
  const pinB = group(mapGroup, 0.14, 0.02, -0.05);
  cyl(pinB, gold, 0.018, 0.085, 0, 0.042, 0);
  ball(pinB, gold, 0.042, 0.042, 0.042, 0, 0.10, 0);

  boardroom.onTick = (t: number) => {
    const collapse = ease(t, cue.bankrupt + 1.2, cue.bankrupt + 2.6);
    fallingStack.rotation.z = -collapse * 1.15;
    fallingStack.position.x = 0.16 + collapse * 0.08;
    const pinPop = ease(t, cue.traffic, cue.traffic + 0.55);
    pinA.scale.setScalar(0.3 + pinPop * 0.9);
    pinB.scale.setScalar(0.3 + ease(t, cue.traffic + 0.25, cue.traffic + 0.85) * 0.9);
  };

  // ── 3. MODEL SET (Tabletop Hotelling's Law & Corner Diorama) ─────────────
  const model = stage("model");
  const { batch: roomMBatch } = buildInteriorRoom(model.group, model.practicals, {
    width: 7.5,
    depth: 5.5,
    height: 3.4,
    wallColor: "#dce6f0",
    dadoColor: "#5c7290",
    hasBackWindow: true,
    pendantIntensity: 0.65,
  });
  void roomMBatch;
  // Tabletop
  box(model.group, wood, 2.80, 0.10, 1.50, 0, 0.85, 0);
  for (const lx of [-1.15, 1.15]) {
    for (const lz of [-0.55, 0.55]) {
      box(model.group, ink, 0.09, 0.85, 0.09, lx, 0.425, lz);
    }
  }
  // Diorama road base
  box(model.group, sidewalk, 2.40, 0.04, 1.15, 0, 0.92, 0);
  box(model.group, asphalt, 2.40, 0.02, 0.34, 0, 0.945, 0.26);

  // Corner-following pair
  const cornerPairGroup = group(model.group, 0, 0.94, -0.05);
  const miniJb = buildMiniStore(cornerPairGroup, "jollibee", signs, -0.28, 0, 0);
  const miniMc = buildMiniStore(cornerPairGroup, "mcdonalds", signs, 0.28, 0, 0);

  // Splitting coin for cue.split
  const coinSplitGroup = group(model.group, 0, 0.95, 0.42);
  const coinLeft = cyl(coinSplitGroup, gold, 0.12, 0.03, -0.04, 0.06, 0);
  coinLeft.rotation.x = Math.PI / 2;
  const coinRight = cyl(coinSplitGroup, gold, 0.12, 0.03, 0.04, 0.06, 0);
  coinRight.rotation.x = Math.PI / 2;

  // Hotelling's Law linear street kiosks (cue.hotelling)
  const hotellingGroup = group(model.group, 0, 0.94, -0.05);
  const kioskRed = buildMiniStore(hotellingGroup, "jollibee", signs, -0.95, 0, 0);
  const kioskGold = buildMiniStore(hotellingGroup, "mcdonalds", signs, 0.95, 0, 0);
  for (let i = -5; i <= 5; i++) {
    buildMiniPawn(hotellingGroup, blue, i * 0.19, 0, 0.32);
  }

  // Comparison crowd (cue.moreCustomers)
  const compareGroup = group(model.group, 0, 0.94, 0);
  // Left side: solo stores far apart with 2 pawns each
  buildMiniStore(compareGroup, "jollibee", signs, -0.92, 0, -0.25).scale.setScalar(0.75);
  buildMiniStore(compareGroup, "mcdonalds", signs, -0.92, 0, 0.25).scale.setScalar(0.75);
  buildMiniPawn(compareGroup, blue, -0.72, 0, -0.25);
  buildMiniPawn(compareGroup, blue, -0.72, 0, 0.25);
  // Right side: clustered side-by-side with big crowd
  buildMiniStore(compareGroup, "jollibee", signs, 0.45, 0, -0.15).scale.setScalar(0.85);
  buildMiniStore(compareGroup, "mcdonalds", signs, 0.85, 0, -0.15).scale.setScalar(0.85);
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 5; col++) {
      buildMiniPawn(compareGroup, blue, 0.34 + col * 0.15, 0, 0.18 + row * 0.15);
    }
  }

  model.onTick = (t: number) => {
    const isHotelling = t >= cue.hotelling && t < cue.research;
    const isCompare = t >= cue.moreCustomers && t < cue.business;
    cornerPairGroup.visible = !isHotelling && !isCompare;
    coinSplitGroup.visible = t >= cue.split - 0.1 && t < cue.hotelling;
    hotellingGroup.visible = isHotelling;
    compareGroup.visible = isCompare;

    if (t < cue.hotelling) {
      // Jollibee first, McDonald's slides in
      miniJb.position.set(-0.28, 0, 0);
      const slideMc = ease(t, cue.follow + 1.0, cue.follow + 2.4);
      miniMc.position.set(1.35 - slideMc * 1.07, (1 - slideMc) * 0.35, 0);
    } else if (t >= cue.freeInfo && t < cue.viceVersa) {
      miniJb.position.set(-0.28, 0, 0);
      const slideMc2 = ease(t, cue.freeInfo + 1.5, cue.freeInfo + 3.0);
      miniMc.position.set(1.25 - slideMc2 * 0.97, (1 - slideMc2) * 0.35, 0);
    } else if (t >= cue.viceVersa) {
      // McDonald's first, Jollibee slides in
      miniMc.position.set(0.28, 0, 0);
      const slideJb = ease(t, cue.viceVersa + 0.4, cue.viceVersa + 1.7);
      miniJb.position.set(-1.25 + slideJb * 0.97, (1 - slideJb) * 0.35, 0);
    }

    // Coin split
    const splitAmt = ease(t, cue.split + 0.3, cue.split + 1.3);
    coinLeft.position.x = -0.02 - splitAmt * 0.18;
    coinRight.position.x = 0.02 + splitAmt * 0.18;

    // Hotelling's Law convergence
    const conv = ease(t, cue.hotelling + 0.5, cue.hotelling + 2.6);
    kioskRed.position.x = -0.95 + conv * 0.70;
    kioskGold.position.x = 0.95 - conv * 0.70;
  };

  return [corner, boardroom, model];
}
