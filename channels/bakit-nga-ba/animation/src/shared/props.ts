// Reusable set-dressing prefabs, minor environmental clutter, architectural trim,
// automated ground scatter, 3-plane horizon backdrops, and deterministic 2D atmospheric particles.
import * as THREE from "three";
import { Batch, V } from "./batch";
import { blobMaterial } from "./cardshade";
import { facetedRockGeo, latheVesselGeo, mountainRidgeGeo, palmFrondGeo, ropeGeo } from "./geo";
import { NOINK } from "./ink";
import {
  barkHD, bambooHD, beamHD, bumpFromTex, capizWindowHD, clayBurnayHD, cobbleHD,
  coralStoneHD, ctex, dirtRoadHD, grassHD, karstHD, mountainHD, nipaThatchHD,
  planksHD, rng, roofHD, sandHD, sawaliHD, stoneHD,
} from "./paint";
import { addWindSway, makeLambert, makeLightBeamMaterial, makeWindowGlowMaterial, twoToneMetal } from "./shade";

export type PropsPalette = {
  grass: THREE.Material;
  sand: THREE.Material;
  dirt: THREE.Material;
  cobble: THREE.Material;
  stone: THREE.Material;
  coralStone: THREE.Material;
  karst: THREE.Material;
  wood: THREE.Material;
  darkWood: THREE.Material;
  planks: THREE.Material;
  nipa: THREE.Material;
  sawali: THREE.Material;
  roofTile: THREE.Material;
  bambooGold: THREE.Material;
  bambooGreen: THREE.Material;
  bambooNode: THREE.Material;
  trunk: THREE.Material;
  palmTrunk: THREE.Material;
  leaves: [THREE.Material, THREE.Material, THREE.Material];
  clay: THREE.Material;
  basket: THREE.Material;
  iron: THREE.Material;
  brass: THREE.Material;
  whiteTrim: THREE.Material;
  capizDay: THREE.Material;
  capizLit: THREE.Material;
  lanternGlow: THREE.Material;
  paper: THREE.Material;
  rope: THREE.Material;
  flowerCols: [THREE.Material, THREE.Material, THREE.Material];
  buntingCols: [THREE.Material, THREE.Material, THREE.Material, THREE.Material];
  distantHill: THREE.Material;
  distantTree: THREE.Material;
};

/** Creates a complete, tone-calibrated two-tone material palette for Filipino & historical scenes. */
export function makeDefaultPropsPalette(): PropsPalette {
  const rough = (
    key: string,
    tex: THREE.CanvasTexture,
    bumpScale: number,
    opts: { tint?: THREE.ColorRepresentation; contrast?: number } = {},
  ) => {
    tex.anisotropy = 16;
    return makeLambert(0xffffff, tex, {
      bumpMap: bumpFromTex(`bump_${key}`, tex, opts.contrast ?? 1.65),
      bumpScale,
      ...(opts.tint !== undefined ? { tint: opts.tint } : {}),
    });
  };

  return {
    grass: rough("grass", grassHD(), 0.14),
    sand: rough("sand", sandHD(), 0.18),
    dirt: rough("dirt", dirtRoadHD(), 0.22),
    cobble: rough("cobble", cobbleHD(), 0.26),
    stone: rough("stone", stoneHD("props_stone"), 0.24),
    coralStone: rough("coral", coralStoneHD("props_coral"), 0.28),
    karst: rough("karst", karstHD("props_karst"), 0.34, { contrast: 1.8 }),
    wood: rough("wood", beamHD(), 0.14),
    darkWood: rough("dwood", beamHD(), 0.14, { tint: 0xa67c52 }),
    planks: rough("planks", planksHD(), 0.18),
    nipa: rough("nipa", nipaThatchHD(), 0.22),
    sawali: rough("sawali", sawaliHD(), 0.16),
    roofTile: rough("roof", roofHD("#c86b52"), 0.20),
    bambooGold: makeLambert(0xffffff, bambooHD("gold")),
    bambooGreen: makeLambert(0xffffff, bambooHD("green")),
    bambooNode: makeLambert(0x6e5128),
    trunk: rough("trunk", barkHD(false), 0.24),
    palmTrunk: rough("palm", barkHD(true), 0.24),
    leaves: [
      addWindSway(new THREE.MeshLambertMaterial({ color: 0x4b9944, side: THREE.DoubleSide }), { amp: 0.055, freq: 1.65 }),
      addWindSway(new THREE.MeshLambertMaterial({ color: 0x5eb24d, side: THREE.DoubleSide }), { amp: 0.06, freq: 1.8 }),
      addWindSway(new THREE.MeshLambertMaterial({ color: 0x73c256, side: THREE.DoubleSide }), { amp: 0.065, freq: 1.95 }),
    ],
    clay: rough("clay", clayBurnayHD(), 0.12),
    basket: rough("basket", sawaliHD(), 0.16, { tint: 0xdcb982 }),
    iron: twoToneMetal(0x4b5468, { specular: 0xc8d0dc, shininess: 32, liftK: 1.25 }),
    brass: twoToneMetal(0xd9a844, { specular: 0xfff0c4, shininess: 36, liftK: 1.2 }),
    whiteTrim: makeLambert(0xf5efe2),
    capizDay: makeLambert(0xffffff, capizWindowHD(false)),
    capizLit: makeWindowGlowMaterial(0xffe19a, 1.35, capizWindowHD(true)),
    lanternGlow: makeWindowGlowMaterial(0xffd478, 1.65),
    paper: makeLambert(0xf7edd5),
    rope: makeLambert(0xb89660),
    flowerCols: [
      makeLambert(0xf8f3e6),
      makeLambert(0xf5cf45),
      makeLambert(0xe86c5c),
    ],
    buntingCols: [
      addWindSway(new THREE.MeshLambertMaterial({ color: 0xd9483b, side: THREE.DoubleSide }), { amp: 0.03, freq: 2.3 }),
      addWindSway(new THREE.MeshLambertMaterial({ color: 0xf2c849, side: THREE.DoubleSide }), { amp: 0.03, freq: 2.3 }),
      addWindSway(new THREE.MeshLambertMaterial({ color: 0x3b78bd, side: THREE.DoubleSide }), { amp: 0.03, freq: 2.3 }),
      addWindSway(new THREE.MeshLambertMaterial({ color: 0xf6efe0, side: THREE.DoubleSide }), { amp: 0.03, freq: 2.3 }),
    ],
    distantHill: rough("mtn", mountainHD("props_mtn"), 0.35, { contrast: 1.8 }),
    distantTree: makeLambert(0x528d4b),
  };
}

// Shared cached geometries for foliage / scatter
const FROND_GEO = palmFrondGeo(1.75, 0.46);
const JAR_GEO = latheVesselGeo([
  [0.01, 0.0],
  [0.16, 0.02],
  [0.26, 0.24],
  [0.24, 0.46],
  [0.13, 0.62],
  [0.16, 0.70],
  [0.12, 0.72],
], 12);
const BASKET_GEO = latheVesselGeo([
  [0.01, 0.0],
  [0.18, 0.02],
  [0.26, 0.22],
  [0.29, 0.36],
  [0.25, 0.36],
  [0.21, 0.14],
], 12);

const SOFT_SHADOW_TEX = (() => {
  const c = typeof document !== "undefined" ? document.createElement("canvas") : null;
  if (!c) return new THREE.Texture();
  c.width = 128;
  c.height = 128;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(64, 64, 10, 64, 64, 60);
  gr.addColorStop(0, "rgba(70,62,82,0.72)");
  gr.addColorStop(0.6, "rgba(70,62,82,0.34)");
  gr.addColorStop(1, "rgba(255,255,255,1)");
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();

/** Soft ground contact shadow under a prop (rendered on NOINK layer using blobMaterial). */
export function addPropShadow(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  rx = 0.85,
  rz = 0.85,
  opacity = 0.85,
): THREE.Mesh {
  const mat = blobMaterial(SOFT_SHADOW_TEX);
  mat.color.setScalar(opacity);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(rx * 2, rz * 2), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y + 0.015, z);
  m.layers.set(NOINK);
  parent.add(m);
  return m;
}

/** Detailed tropical palm: 5 curved tapered trunk segments + coconut cluster + 8 arched palm fronds. */
export function addDetailedPalm(
  batch: Batch,
  pal: PropsPalette,
  x: number,
  y: number,
  z: number,
  h = 4.6,
  lean = 0.2,
  seed = 1,
) {
  const R = rng(seed * 97 + 13);
  const segs = 5;
  const sh = h / segs;
  let cx = x, cy = y, cz = z;
  const yaw = R() * Math.PI * 2;
  const lx = Math.cos(yaw) * lean, lz = Math.sin(yaw) * lean;

  for (let i = 0; i < segs; i++) {
    const t = i / (segs - 1);
    const rBot = (0.18 - i * 0.02) * (h / 4.6);
    const rTop = (0.16 - i * 0.02) * (h / 4.6);
    const dx = lx * (0.35 + t * 0.7) * 0.28;
    const dz = lz * (0.35 + t * 0.7) * 0.28;
    batch.cyl(pal.palmTrunk, rTop, rBot, sh + 0.08, cx + dx * 0.5, cy + sh * 0.5, cz + dz * 0.5, 8, dz * 0.5, -dx * 0.5, 0, {
      uvMode: "world",
      tile: 1.5,
      ao: i === 0 ? { groundY: y, height: 0.6, min: 0.76 } : false,
    });
    cx += dx;
    cy += sh;
    cz += dz;
  }

  // Coconut cluster beneath the crown
  for (let c = 0; c < 3; c++) {
    const a = yaw + (c * Math.PI * 2) / 3;
    batch.sph(pal.darkWood, 0.13, cx + Math.cos(a) * 0.18, cy - 0.12, cz + Math.sin(a) * 0.18, 1, 1.1, 1, 7);
  }

  // 8 arched palm fronds in two tiers
  const frondCount = 8;
  for (let i = 0; i < frondCount; i++) {
    const ang = yaw + (i / frondCount) * Math.PI * 2 + (R() - 0.5) * 0.22;
    const pitch = i % 2 === 0 ? 0.22 + R() * 0.12 : -0.05 + R() * 0.12;
    const sc = (0.88 + R() * 0.28) * Math.max(0.75, h / 4.8);
    batch.add(FROND_GEO, pal.leaves[i % pal.leaves.length], {
      uvMode: "preserve",
      tr: (g) =>
        g.scale(sc, sc, sc)
          .rotateZ(pitch)
          .rotateY(ang)
          .translate(cx, cy + 0.04, cz),
    });
  }
}

/** Layered tropical tree: tapered trunk with root flare + 4 overlapping faceted foliage lobes. */
export function addLayeredTree(
  batch: Batch,
  pal: PropsPalette,
  x: number,
  y: number,
  z: number,
  h = 3.2,
  seed = 1,
) {
  const R = rng(seed * 131 + 7);
  const trunkH = h * 0.58;
  batch.cyl(pal.trunk, 0.13, 0.24, trunkH, x, y + trunkH * 0.5, z, 8, 0, 0, 0, {
    uvMode: "world",
    tile: 1.5,
    ao: { groundY: y, height: 0.55, min: 0.76 },
  });
  const topY = y + trunkH;
  const lobes: [number, number, number, number][] = [
    [0, 0.52, 0, 1.05],
    [-0.55, 0.22, 0.25, 0.78],
    [0.52, 0.26, -0.22, 0.80],
    [0.05, 0.30, 0.52, 0.72],
  ];
  lobes.forEach(([ox, oy, oz, rad], idx) => {
    const r = rad * (h / 3.2) * (0.92 + R() * 0.18);
    const geo = facetedRockGeo(r, 1, seed + idx * 17, [1.15, 0.82, 1.1]);
    batch.add(geo, pal.leaves[(seed + idx) % pal.leaves.length], {
      uvMode: "world",
      tile: 2,
      tr: (g) => g.translate(x + ox * (h / 3.2), topY + oy * (h / 3.2), z + oz * (h / 3.2)),
    });
  });
}

/** Clustered faceted limestone karst formation with optional crown trees/palms. */
export function addKarstCluster(
  batch: Batch,
  pal: PropsPalette,
  x: number,
  y: number,
  z: number,
  w = 5.5,
  h = 4.6,
  d = 4.0,
  seed = 1,
  withFoliage = true,
) {
  const R = rng(seed * 211 + 5);
  const count = 5;
  for (let i = 0; i < count; i++) {
    const fx = x + (i - (count - 1) / 2) * (w * 0.24) + (R() - 0.5) * 0.6;
    const fz = z + (R() - 0.5) * d * 0.45;
    const fh = h * (0.62 + (1 - Math.abs(i - 2) * 0.22) * 0.38);
    const fr = Math.max(w, d) * (0.28 + R() * 0.12);
    const geo = facetedRockGeo(fr, 1, seed + i * 31, [1.0, fh / fr, 0.9]);
    batch.add(geo, pal.karst, {
      uvMode: "world",
      tile: 3,
      ao: { groundY: y, height: 0.75, min: 0.74 },
      tr: (g) => g.translate(fx, y + fh * 0.48, fz),
    });
  }
  if (withFoliage) {
    addLayeredTree(batch, pal, x - w * 0.22, y + h * 0.88, z, 2.1, seed + 101);
    addDetailedPalm(batch, pal, x + w * 0.24, y + h * 0.84, z + 0.3, 2.8, 0.22, seed + 202);
  }
}

export type BuildingOpts = {
  x: number;
  y?: number;
  z: number;
  w?: number;
  h?: number;
  d?: number;
  ry?: number;
  style?: "coral" | "bahayKubo" | "plaster";
  litWindows?: boolean;
  door?: boolean;
};

/**
 * Multi-layered architectural building with stone plinth, corner pilasters, recessed framed
 * capiz/shuttered windows with sills, framed door with step, and overhanging gabled roof.
 */
export function addArchitecturalBuilding(batch: Batch, pal: PropsPalette, opts: BuildingOpts) {
  const {
    x,
    y = 0,
    z,
    w = 5.4,
    h = 3.4,
    d = 4.2,
    ry = 0,
    style = "coral",
    litWindows = false,
    door = true,
  } = opts;

  const wallMat = style === "bahayKubo" ? pal.sawali : style === "coral" ? pal.coralStone : pal.stone;
  const roofMat = style === "bahayKubo" ? pal.nipa : pal.roofTile;
  const winMat = litWindows ? pal.capizLit : pal.capizDay;

  const place = (g: THREE.BufferGeometry) => (ry ? g.rotateY(ry).translate(x, y, z) : g.translate(x, y, z));

  // Stone plinth base
  const plinthH = 0.42;
  batch.add(new THREE.BoxGeometry(w + 0.24, plinthH, d + 0.24), pal.stone, {
    uvMode: "world",
    tile: 2,
    ao: { groundY: 0, height: 0.32, min: 0.78 },
    tr: (g) => place(g.translate(0, plinthH * 0.5, 0)),
  });

  // Main walls
  batch.add(new THREE.BoxGeometry(w, h, d), wallMat, {
    uvMode: "world",
    tile: 2.2,
    ao: { groundY: 0, height: 0.7, min: 0.82 },
    tr: (g) => place(g.translate(0, plinthH + h * 0.5, 0)),
  });

  // 4 corner timber/stone pilasters + top cornice band
  const pilMat = style === "bahayKubo" ? pal.bambooGold : pal.darkWood;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      batch.add(new THREE.BoxGeometry(0.24, h + 0.06, 0.24), pilMat, {
        uvMode: "world",
        tile: 1.5,
        tr: (g) => place(g.translate(sx * (w * 0.5 - 0.04), plinthH + h * 0.5, sz * (d * 0.5 - 0.04))),
      });
    }
  }
  batch.add(new THREE.BoxGeometry(w + 0.22, 0.16, d + 0.22), pal.whiteTrim, {
    uvMode: "world",
    tile: 2,
    tr: (g) => place(g.translate(0, plinthH + h - 0.04, 0)),
  });

  // Gable wall triangles + overhanging roof slopes + ridge beam
  const gableH = 1.45;
  const shape = new THREE.Shape().moveTo(-w * 0.5, 0).lineTo(0, gableH).lineTo(w * 0.5, 0).closePath();
  batch.add(new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false }), wallMat, {
    uvMode: "world",
    tile: 2.2,
    tr: (g) => place(g.translate(0, plinthH + h, -d * 0.5)),
  });

  const slopeLen = Math.hypot(w * 0.5 + 0.45, gableH + 0.22);
  const slopeAng = Math.atan2(gableH, w * 0.5);
  for (const side of [-1, 1]) {
    batch.add(new THREE.BoxGeometry(slopeLen, 0.16, d + 0.75), roofMat, {
      uvMode: "world",
      tile: 2.2,
      tr: (g) =>
        place(
          g.rotateZ(-side * slopeAng).translate(side * (w * 0.25 + 0.14), plinthH + h + gableH * 0.5 + 0.04, 0),
        ),
    });
  }
  // Roof ridge cap
  batch.add(new THREE.BoxGeometry(0.28, 0.20, d + 0.85), pal.darkWood, {
    uvMode: "world",
    tile: 2,
    tr: (g) => place(g.translate(0, plinthH + h + gableH + 0.08, 0)),
  });

  // Front facade windows & optional door (+Z face)
  const fz = d * 0.5;
  const winXs = door ? [-w * 0.30, w * 0.30] : [-w * 0.26, w * 0.26];
  for (const wx of winXs) {
    const wy = plinthH + h * 0.56;
    // White frame + recessed sill
    batch.add(new THREE.BoxGeometry(0.96, 1.18, 0.10), pal.whiteTrim, {
      uvMode: "world",
      tile: 1,
      tr: (g) => place(g.translate(wx, wy, fz + 0.03)),
    });
    batch.add(new THREE.BoxGeometry(1.12, 0.11, 0.18), pal.whiteTrim, {
      uvMode: "world",
      tile: 1,
      tr: (g) => place(g.translate(wx, wy - 0.61, fz + 0.06)),
    });
    // Capiz window pane (uses preserve UV so 4x4 grid maps 1:1!)
    batch.add(new THREE.PlaneGeometry(0.80, 1.02), winMat, {
      uvMode: "preserve",
      tr: (g) => place(g.translate(wx, wy, fz + 0.09)),
    });
    // Flanking wooden shutters
    for (const s of [-1, 1]) {
      batch.add(new THREE.BoxGeometry(0.32, 1.04, 0.06), pal.darkWood, {
        uvMode: "world",
        tile: 1,
        tr: (g) => place(g.translate(wx + s * 0.66, wy, fz + 0.04)),
      });
    }
  }

  if (door) {
    // Stone step + framed wooden door
    batch.add(new THREE.BoxGeometry(1.45, 0.22, 0.55), pal.stone, {
      uvMode: "world",
      tile: 1.5,
      tr: (g) => place(g.translate(0, 0.11, fz + 0.26)),
    });
    batch.add(new THREE.BoxGeometry(1.20, 2.08, 0.12), pal.whiteTrim, {
      uvMode: "world",
      tile: 1,
      tr: (g) => place(g.translate(0, plinthH + 1.04, fz + 0.03)),
    });
    batch.add(new THREE.BoxGeometry(0.98, 1.94, 0.14), pal.darkWood, {
      uvMode: "world",
      tile: 1.2,
      tr: (g) => place(g.translate(0, plinthH + 0.97, fz + 0.05)),
    });
    batch.add(new THREE.SphereGeometry(0.055, 8, 6), pal.brass, {
      uvMode: "preserve",
      tr: (g) => place(g.translate(0.32, plinthH + 0.95, fz + 0.14)),
    });
  }
}

/** Clay burnay / banga jar prefab. */
export function addClayJar(batch: Batch, pal: PropsPalette, x: number, y: number, z: number, scale = 1) {
  batch.add(JAR_GEO, pal.clay, {
    uvMode: "preserve",
    ao: { groundY: y, height: 0.24 * scale, min: 0.78 },
    tr: (g) => g.scale(scale, scale, scale).translate(x, y, z),
  });
}

/** Woven kaing / bayong basket prefab with optional produce mound inside. */
export function addWovenBasket(
  batch: Batch,
  pal: PropsPalette,
  x: number,
  y: number,
  z: number,
  scale = 1,
  contentsMat?: THREE.Material,
) {
  batch.add(BASKET_GEO, pal.basket, {
    uvMode: "preserve",
    ao: { groundY: y, height: 0.18 * scale, min: 0.8 },
    tr: (g) => g.scale(scale, scale, scale).translate(x, y, z),
  });
  if (contentsMat) {
    batch.sph(contentsMat, 0.19 * scale, x, y + 0.30 * scale, z, 1.15, 0.65, 1.15, 8);
  }
}

/** Detailed wooden crate with corner battens and front cross-brace. */
export function addCrate(
  batch: Batch,
  pal: PropsPalette,
  x: number,
  y: number,
  z: number,
  s = 0.75,
  yaw = 0,
) {
  const tr = (g: THREE.BufferGeometry) => {
    if (yaw) g.rotateY(yaw);
    return g.translate(x, y, z);
  };
  batch.add(new THREE.BoxGeometry(s, s * 0.88, s), pal.planks, {
    uvMode: "world",
    tile: s * 1.1,
    ao: { groundY: 0, height: s * 0.35, min: 0.78 },
    tr: (g) => tr(g.translate(0, s * 0.44, 0)),
  });
  // Corner framing battens
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      batch.add(new THREE.BoxGeometry(s * 0.12, s * 0.90, s * 0.12), pal.darkWood, {
        uvMode: "world",
        tile: 1,
        tr: (g) => tr(g.translate(sx * s * 0.46, s * 0.45, sz * s * 0.46)),
      });
    }
  }
  // Top lid rim
  batch.add(new THREE.BoxGeometry(s * 1.06, s * 0.09, s * 1.06), pal.darkWood, {
    uvMode: "world",
    tile: 1,
    tr: (g) => tr(g.translate(0, s * 0.89, 0)),
  });
}

/** Segmented bamboo fence between (x0, z0) and (x1, z1). */
export function addBambooFence(
  batch: Batch,
  pal: PropsPalette,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  y = 0,
  h = 1.05,
) {
  const dx = x1 - x0, dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  if (len < 0.2) return;
  const yaw = Math.atan2(dx, dz);
  const nPosts = Math.max(2, Math.round(len / 0.95) + 1);

  for (let i = 0; i < nPosts; i++) {
    const t = i / (nPosts - 1);
    const px = x0 + dx * t, pz = z0 + dz * t;
    batch.cyl(pal.bambooGold, 0.048, 0.055, h, px, y + h * 0.5, pz, 8, 0, 0, 0, {
      uvMode: "world",
      tile: 1,
      ao: { groundY: y, height: 0.35, min: 0.78 },
    });
    batch.cyl(pal.bambooNode, 0.058, 0.058, 0.032, px, y + h * 0.52, pz, 8);
  }
  const mx = (x0 + x1) * 0.5, mz = (z0 + z1) * 0.5;
  for (const ry of [0.35 * h, 0.76 * h]) {
    batch.add(new THREE.CylinderGeometry(0.036, 0.036, len + 0.08, 7), pal.bambooGold, {
      uvMode: "world",
      tile: 1.5,
      tr: (g) => g.rotateX(Math.PI / 2).rotateY(yaw).translate(mx, y + ry, mz),
    });
  }
}

/** Timber lantern post with iron arm, glowing lantern housing (NOINK), and soft additive light cone. */
export function addLanternPost(
  batch: Batch,
  pal: PropsPalette,
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  h = 2.6,
  withBeam = true,
  beamColor: THREE.ColorRepresentation = 0xffdd94,
): { bulb: THREE.Mesh; beam: THREE.Mesh | null } {
  batch.cyl(pal.darkWood, 0.075, 0.10, h, x, y + h * 0.5, z, 8, 0, 0, 0, {
    uvMode: "world",
    tile: 1.5,
    ao: { groundY: y, height: 0.5, min: 0.78 },
  });
  batch.box(pal.iron, 0.62, 0.07, 0.07, x + 0.25, y + h - 0.08, z);
  batch.cyl(pal.iron, 0.16, 0.06, 0.12, x + 0.50, y + h - 0.16, z, 6);

  // Glowing lantern glass + additive light cone live on NOINK
  const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.22, 8), pal.lanternGlow);
  bulb.position.set(x + 0.50, y + h - 0.30, z);
  bulb.layers.set(NOINK);
  parent.add(bulb);

  let beam: THREE.Mesh | null = null;
  if (withBeam) {
    const coneH = Math.max(1.4, h - 0.25);
    const beamGeo = new THREE.ConeGeometry(coneH * 0.42, coneH, 16, 1, true);
    beam = new THREE.Mesh(beamGeo, makeLightBeamMaterial(beamColor, 0.22));
    beam.position.set(x + 0.50, y + h - 0.32 - coneH * 0.5, z);
    beam.layers.set(NOINK);
    parent.add(beam);
  }
  return { bulb, beam };
}

/** Hanging fiesta banderitas (catenary rope + triangular bunting flags). */
export function addBanderitas(
  batch: Batch,
  pal: PropsPalette,
  p0: [number, number, number],
  p1: [number, number, number],
  sag = 0.45,
) {
  const segs = 12;
  const pts: [number, number, number][] = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const x = p0[0] + (p1[0] - p0[0]) * t;
    const y = p0[1] + (p1[1] - p0[1]) * t - 4 * sag * t * (1 - t);
    const z = p0[2] + (p1[2] - p0[2]) * t;
    pts.push([x, y, z]);
  }
  batch.add(ropeGeo(pts, 0.018, 16, 5), pal.rope, { uvMode: "preserve" });

  const dx = p1[0] - p0[0], dz = p1[2] - p0[2];
  const len = Math.hypot(dx, dz) || 1;
  const tx = dx / len, tz = dz / len;
  const nFlags = Math.max(4, Math.floor(len / 0.42));
  for (let i = 1; i < nFlags; i++) {
    const t = i / nFlags;
    const fx = p0[0] + dx * t;
    const fy = p0[1] + (p1[1] - p0[1]) * t - 4 * sag * t * (1 - t);
    const fz = p0[2] + dz * t;
    const pen = new THREE.BufferGeometry();
    const hw = 0.12;
    pen.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(
        [
          fx - tx * hw, fy, fz - tz * hw,
          fx + tx * hw, fy, fz + tz * hw,
          fx, fy - 0.28, fz,
        ],
        3,
      ),
    );
    pen.computeVertexNormals();
    batch.add(pen, pal.buntingCols[i % pal.buntingCols.length], { uvMode: "preserve" });
  }
}

/** Workbench tabletop clutter: wooden mallet, hand saw, wood blocks, and rolled blueprint scroll. */
export function addWorkbenchClutter(
  batch: Batch,
  pal: PropsPalette,
  x: number,
  y: number,
  z: number,
  seed = 1,
) {
  const R = rng(seed * 73 + 19);
  // Wooden mallet
  batch.cyl(pal.darkWood, 0.025, 0.028, 0.34, x - 0.32, y + 0.03, z + 0.14, 7, Math.PI / 2, 0, 0.4);
  batch.box(pal.wood, 0.13, 0.08, 0.09, x - 0.26, y + 0.045, z + 0.01, 0.4);
  // Hand saw (handle + steel blade)
  batch.box(pal.iron, 0.42, 0.014, 0.11, x + 0.28, y + 0.012, z + 0.12, -0.35);
  batch.box(pal.darkWood, 0.12, 0.036, 0.13, x + 0.48, y + 0.022, z + 0.19, -0.35);
  // Rolled paper blueprint / scroll
  batch.cyl(pal.paper, 0.042, 0.042, 0.46, x + 0.05, y + 0.044, z - 0.18, 10, 0, Math.PI / 2, 0.18);
  // Small wood offcut blocks
  for (let i = 0; i < 3; i++) {
    batch.box(
      pal.wood,
      0.11 + R() * 0.08,
      0.06,
      0.09 + R() * 0.06,
      x - 0.06 + (R() - 0.5) * 0.26,
      y + 0.03,
      z + 0.22 + (R() - 0.5) * 0.12,
      R() * Math.PI,
    );
  }
}

export type ScatterKind = "tuft" | "flower" | "pebble" | "driftwood" | "reed";

/** Deterministically scatters ground micro-details while skipping any `avoid` circles. */
export function scatterGround(
  batch: Batch,
  pal: PropsPalette,
  bounds: { x0: number; x1: number; z0: number; z1: number; y: number },
  opts: {
    count: number;
    kinds: ScatterKind[];
    seed?: number;
    avoid?: { x: number; z: number; r: number }[];
  },
) {
  const { count, kinds, seed = 1, avoid = [] } = opts;
  const R = rng(seed * 313 + 29);
  for (let i = 0; i < count; i++) {
    const px = bounds.x0 + R() * (bounds.x1 - bounds.x0);
    const pz = bounds.z0 + R() * (bounds.z1 - bounds.z0);
    if (avoid.some((a) => Math.hypot(px - a.x, pz - a.z) < a.r)) continue;
    const kind = kinds[Math.floor(R() * kinds.length) % kinds.length];
    const py = bounds.y;
    const s = 0.8 + R() * 0.5;

    if (kind === "tuft") {
      for (let b = 0; b < 3; b++) {
        const ang = (b / 3) * Math.PI * 2 + R() * 0.6;
        batch.cone(
          pal.leaves[b % pal.leaves.length],
          0.055 * s,
          0.26 * s,
          px + Math.cos(ang) * 0.05,
          py + 0.11 * s,
          pz + Math.sin(ang) * 0.05,
          5,
          Math.sin(ang) * 0.28,
          -Math.cos(ang) * 0.28,
        );
      }
    } else if (kind === "flower") {
      batch.cyl(pal.leaves[0], 0.015, 0.015, 0.16 * s, px, py + 0.08 * s, pz, 5);
      batch.sph(pal.flowerCols[i % pal.flowerCols.length], 0.055 * s, px, py + 0.17 * s, pz, 1.2, 0.6, 1.2, 6);
    } else if (kind === "pebble") {
      const geo = facetedRockGeo(0.11 * s, 0, seed + i, [1.25, 0.65, 1.0]);
      batch.add(geo, pal.stone, {
        uvMode: "world",
        tile: 1,
        tr: (g) => g.rotateY(R() * Math.PI).translate(px, py + 0.04 * s, pz),
      });
    } else if (kind === "driftwood") {
      batch.cyl(pal.darkWood, 0.045 * s, 0.065 * s, 0.72 * s, px, py + 0.045 * s, pz, 6, Math.PI / 2, 0, R() * Math.PI);
    } else if (kind === "reed") {
      for (let b = 0; b < 4; b++) {
        const ox = (R() - 0.5) * 0.18, oz = (R() - 0.5) * 0.18;
        batch.cyl(pal.leaves[1], 0.012, 0.022, 0.58 * s, px + ox, py + 0.28 * s, pz + oz, 5, (R() - 0.5) * 0.22, (R() - 0.5) * 0.22);
      }
    }
  }
}

/**
 * Adds distant rolling hills, treeline silhouettes, and optional coastal islets in a ring
 * around `center` so horizons never drop straight into an empty void.
 */
export function addHorizonBackdrop(
  batch: Batch,
  pal: PropsPalette,
  center: [number, number, number],
  opts: { radius?: number; hills?: number; trees?: number; islets?: boolean; seed?: number } = {},
) {
  const { radius = 58, hills = 10, trees = 18, islets = false, seed = 1 } = opts;
  const [cx, cy, cz] = center;
  const R = rng(seed * 419 + 11);

  for (let i = 0; i < hills; i++) {
    const a = -Math.PI * 0.92 + (i / Math.max(1, hills - 1)) * Math.PI * 0.84;
    const dist = radius + (R() - 0.5) * 18;
    const hx = cx + Math.cos(a) * dist;
    const hz = cz + Math.sin(a) * dist;
    const mw = 28 + R() * 18;
    const md = 18 + R() * 10;
    const mh = 8 + R() * 8;
    const geo = mountainRidgeGeo(mw, md, mh, seed + i * 23, 14, 9, 7);
    batch.add(geo, islets && i % 3 === 0 ? pal.karst : pal.distantHill, {
      uvMode: "preserve",
      tr: (g) => g.rotateY(a + Math.PI * 0.5).translate(hx, cy - 0.5, hz),
    });
  }

  for (let i = 0; i < trees; i++) {
    const a = -Math.PI * 0.88 + (i / Math.max(1, trees - 1)) * Math.PI * 0.76;
    const dist = radius * 0.72 + (R() - 0.5) * 10;
    const tx = cx + Math.cos(a) * dist;
    const tz = cz + Math.sin(a) * dist;
    const tr = 2.1 + R() * 1.6;
    batch.sph(pal.distantTree, tr, tx, cy + tr * 0.75, tz, 1.3, 0.85, 1.2, 7);
  }
}

export type AmbientParticleKind = "dust" | "firefly" | "leaf";

export type AmbientParticlesHandle = {
  group: THREE.Group;
  update: (t: number) => void;
};

/**
 * Deterministic 2D/billboard atmospheric particles (dust motes, golden-hour fireflies, drifting leaves)
 * placed on the NOINK layer for frame-accurate Remotion playback.
 */
export function createAmbientParticles(
  parent: THREE.Object3D,
  count: number,
  bounds: { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number },
  kind: AmbientParticleKind = "dust",
  seed = 1,
): AmbientParticlesHandle {
  const R = rng(seed * 577 + 3);
  const group = new THREE.Group();
  parent.add(group);

  const tex = ctex(`ambParticle_${kind}`, 64, 64, (g) => {
    g.clearRect(0, 0, 64, 64);
    if (kind === "leaf") {
      g.fillStyle = "#8bc34a";
      g.beginPath();
      g.ellipse(32, 32, 22, 10, -0.4, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = "#3a5c22";
      g.lineWidth = 3;
      g.stroke();
    } else {
      const col = kind === "firefly" ? "255,232,120" : "255,248,225";
      const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30);
      gr.addColorStop(0, `rgba(${col},1)`);
      gr.addColorStop(0.5, `rgba(${col},0.55)`);
      gr.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = gr;
      g.fillRect(0, 0, 64, 64);
    }
  });

  const color = kind === "firefly" ? new THREE.Color(1.4, 1.15, 0.45) : new THREE.Color(1, 1, 1);
  const mat = new THREE.SpriteMaterial({
    map: tex,
    color,
    transparent: true,
    opacity: kind === "dust" ? 0.65 : 0.9,
    depthWrite: false,
    blending: kind === "firefly" ? THREE.AdditiveBlending : THREE.NormalBlending,
  });

  const items: { sprite: THREE.Sprite; bx: number; by: number; bz: number; ph: number; sp: number; sz: number }[] = [];
  for (let i = 0; i < count; i++) {
    const sprite = new THREE.Sprite(mat);
    sprite.layers.set(NOINK);
    const sz = kind === "leaf" ? 0.14 + R() * 0.08 : 0.08 + R() * 0.07;
    sprite.scale.set(sz, sz, 1);
    group.add(sprite);
    items.push({
      sprite,
      bx: bounds.x0 + R() * (bounds.x1 - bounds.x0),
      by: bounds.y0 + R() * (bounds.y1 - bounds.y0),
      bz: bounds.z0 + R() * (bounds.z1 - bounds.z0),
      ph: R() * Math.PI * 2,
      sp: 0.6 + R() * 1.1,
      sz,
    });
  }

  const update = (t: number) => {
    for (const it of items) {
      const a = t * it.sp + it.ph;
      if (kind === "leaf") {
        const spanY = Math.max(1, bounds.y1 - bounds.y0);
        const fall = ((t * 0.45 * it.sp + it.ph) % spanY);
        it.sprite.position.set(
          it.bx + Math.sin(a * 1.6) * 0.45,
          bounds.y1 - fall,
          it.bz + Math.cos(a * 1.2) * 0.25,
        );
      } else {
        it.sprite.position.set(
          it.bx + Math.sin(a) * 0.22,
          it.by + Math.cos(a * 0.85) * 0.18,
          it.bz + Math.sin(a * 0.7 + 1.2) * 0.16,
        );
        if (kind === "firefly") {
          const pulse = 0.55 + 0.45 * Math.sin(t * 3.5 + it.ph);
          it.sprite.scale.setScalar(it.sz * (0.75 + 0.5 * pulse));
        }
      }
    }
  };

  update(0);
  return { group, update };
}

// Re-export V so consumers only importing props+batch stay clean
export { V };
