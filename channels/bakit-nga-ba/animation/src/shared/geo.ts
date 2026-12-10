// Deterministic procedural geometry helpers for faceted rocks, terrain hills, arched palm fronds,
// lathe pottery vessels, and tube ropes. Zero Math.random() so Remotion frame renders stay identical.
import * as THREE from "three";

const hash3 = (ix: number, iy: number, iz: number, seed: number) => {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(iz, 2147483647) + Math.imul(seed, 1597334677);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
};

/** Smooth deterministic 3D value noise in [0, 1]. */
export function noise3(x: number, y: number, z: number, seed = 1): number {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = x - ix, fy = y - iy, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const uz = fz * fz * (3 - 2 * fz);
  const c000 = hash3(ix, iy, iz, seed);
  const c100 = hash3(ix + 1, iy, iz, seed);
  const c010 = hash3(ix, iy + 1, iz, seed);
  const c110 = hash3(ix + 1, iy + 1, iz, seed);
  const c001 = hash3(ix, iy, iz + 1, seed);
  const c101 = hash3(ix + 1, iy, iz + 1, seed);
  const c011 = hash3(ix, iy + 1, iz + 1, seed);
  const c111 = hash3(ix + 1, iy + 1, iz + 1, seed);
  const x00 = c000 + (c100 - c000) * ux;
  const x10 = c010 + (c110 - c010) * ux;
  const x01 = c001 + (c101 - c001) * ux;
  const x11 = c011 + (c111 - c011) * ux;
  const y0 = x00 + (x10 - x00) * uy;
  const y1 = x01 + (x11 - x01) * uy;
  return y0 + (y1 - y0) * uz;
}

/**
 * Faceted rock / karst boulder geometry: deterministic noise-displaced icosahedron
 * converted to non-indexed flat face normals so two-tone shading and ink creases read crisply.
 */
export function facetedRockGeo(
  radius: number,
  detail = 1,
  seed = 1,
  scale: [number, number, number] = [1, 0.75, 1],
): THREE.BufferGeometry {
  const raw = new THREE.IcosahedronGeometry(radius, detail);
  const pos = raw.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const len = Math.hypot(x, y, z) || 1;
    const nx = x / len, ny = y / len, nz = z / len;
    const n1 = noise3(nx * 2.1 + 3.1, ny * 2.1 + 1.7, nz * 2.1 + 5.3, seed);
    const n2 = noise3(nx * 4.5 + 7.2, ny * 4.5 + 2.9, nz * 4.5 + 1.4, seed + 19);
    const disp = 0.74 + n1 * 0.36 + n2 * 0.14;
    pos.setXYZ(i, x * disp * scale[0], y * disp * scale[1], z * disp * scale[2]);
  }
  const flat = raw.index ? raw.toNonIndexed() : raw;
  flat.computeVertexNormals();
  return flat;
}

/**
 * Displaced horizontal terrain patch with recomputed normals and world-tiled UVs.
 */
export function terrainHillGeo(
  w: number,
  d: number,
  segX: number,
  segZ: number,
  heightFn: (x: number, z: number) => number,
  tile = 4,
): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(w, d, segX, segZ);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  const inv = tile > 0 ? 1 / tile : 0.25;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, heightFn(x, z));
    if (uv) uv.setXY(i, x * inv, z * inv);
  }
  const out = g.index ? g.toNonIndexed() : g;
  out.computeVertexNormals();
  return out;
}

/**
 * Arched V-folded palm frond geometry extending along +X from the stem origin (0,0,0).
 */
export function palmFrondGeo(len = 1.8, width = 0.48): THREE.BufferGeometry {
  const segs = 6;
  const positions: number[] = [];
  const uvs: number[] = [];

  const pt = (i: number, side: -1 | 0 | 1): [number, number, number] => {
    const t = i / segs;
    const x = t * len;
    const archY = Math.sin(t * Math.PI * 0.85) * 0.24 - t * t * 0.62;
    const taper = Math.sin(Math.pow(t, 0.65) * Math.PI) * (1 - 0.25 * t);
    const halfW = side === 0 ? 0 : side * width * 0.5 * Math.max(0.06, taper);
    const droop = side === 0 ? 0.045 * (1 - t * 0.6) : -0.055 * taper;
    return [x, archY + droop, halfW];
  };

  const pushTri = (a: [number, number, number], b: [number, number, number], c: [number, number, number], ua: number, ub: number, uc: number) => {
    positions.push(...a, ...b, ...c);
    uvs.push(ua, 0.5, ub, 0.5, uc, 0.5);
  };

  for (let i = 0; i < segs; i++) {
    const t0 = i / segs, t1 = (i + 1) / segs;
    const c0 = pt(i, 0), c1 = pt(i + 1, 0);
    const l0 = pt(i, -1), l1 = pt(i + 1, -1);
    const r0 = pt(i, 1), r1 = pt(i + 1, 1);

    // Left blade half (top & bottom double-sided via both windings)
    pushTri(c0, l0, l1, t0, t0, t1);
    pushTri(c0, l1, c1, t0, t1, t1);
    pushTri(c0, l1, l0, t0, t1, t0);
    pushTri(c0, c1, l1, t0, t1, t1);

    // Right blade half
    pushTri(c0, r1, r0, t0, t1, t0);
    pushTri(c0, c1, r1, t0, t1, t1);
    pushTri(c0, r0, r1, t0, t0, t1);
    pushTri(c0, r1, c1, t0, t1, t1);
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.computeVertexNormals();
  return g;
}

/**
 * Lathe vessel geometry (burnay jar, banga pot, bowl, bell) from [radius, y] control points.
 */
export function latheVesselGeo(profile: [number, number][], segs = 14): THREE.BufferGeometry {
  const pts = profile.map(([r, y]) => new THREE.Vector2(r, y));
  const raw = new THREE.LatheGeometry(pts, segs);
  const g = raw.index ? raw.toNonIndexed() : raw;
  g.computeVertexNormals();
  return g;
}

/**
 * Tube rope / cable geometry along a Catmull-Rom curve through 3D points.
 */
export function ropeGeo(
  points: [number, number, number][],
  radius = 0.025,
  tubularSegs = 20,
  radialSegs = 6,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const raw = new THREE.TubeGeometry(curve, tubularSegs, radius, radialSegs, false);
  return raw.index ? raw.toNonIndexed() : raw;
}

/**
 * Undulating ground / sand / dirt terrain patch using 2-octave deterministic noise
 * with recomputed normals and world-tiled UVs.
 */
export function roughGroundGeo(
  w: number,
  d: number,
  segX = 24,
  segZ = 16,
  amp = 0.08,
  seed = 1,
  tile = 3,
): THREE.BufferGeometry {
  return terrainHillGeo(
    w,
    d,
    segX,
    segZ,
    (x, z) => {
      const n1 = noise3(x * 0.28 + 3.1, 0.5, z * 0.28 + 1.7, seed) - 0.5;
      const n2 = noise3(x * 0.85 + 7.4, 1.2, z * 0.85 + 4.9, seed + 17) - 0.5;
      return (n1 * 0.72 + n2 * 0.28) * 2.0 * amp;
    },
    tile,
  );
}

/**
 * Ridged, multi-octave rocky mountain / hill geometry with flat face normals and
 * world-tiled UVs so slopes catch crisp two-tone sun/shade planes and ink contours.
 */
export function mountainRidgeGeo(
  w: number,
  d: number,
  h: number,
  seed = 1,
  segX = 16,
  segZ = 10,
  tile = 7,
): THREE.BufferGeometry {
  return terrainHillGeo(
    w,
    d,
    segX,
    segZ,
    (x, z) => {
      const nx = x / Math.max(w * 0.5, 1e-4);
      const nz = z / Math.max(d * 0.5, 1e-4);
      const falloff = Math.max(0, 1 - nx * nx) * Math.max(0, 1 - nz * nz);
      if (falloff <= 0) return 0;
      const r1 = 1 - Math.abs(noise3(x * 0.08 + 2.3, 0.4, z * 0.08 + 5.1, seed) * 2 - 1);
      const r2 = 1 - Math.abs(noise3(x * 0.22 + 8.7, 1.1, z * 0.22 + 3.4, seed + 29) * 2 - 1);
      return h * Math.pow(falloff, 0.78) * (0.45 + 0.40 * r1 + 0.15 * r2);
    },
    tile,
  );
}
