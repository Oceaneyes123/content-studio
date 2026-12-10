// Shared UV-preserving geometry batcher with automatic world-space box/triplanar UV projection
// and optional ground-contact vertex AO for two-tone cartoon 3D worlds.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const f32 = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => {
  const out = new Float32Array(a.count * a.itemSize);
  for (let i = 0; i < a.count; i++) {
    for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent(i, k);
  }
  return new THREE.Float32BufferAttribute(out, a.itemSize);
};

/** Quad a,b,c,d counter-clockwise seen from its front; uv (u0,v0) at a, (u1,v1) at c. */
export const quad = (
  a: THREE.Vector3,
  b: THREE.Vector3,
  c: THREE.Vector3,
  d: THREE.Vector3,
  u1 = 1,
  v1 = 1,
  u0 = 0,
  v0 = 0,
) => {
  const g = new THREE.BufferGeometry();
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize();
  g.setAttribute("position", new THREE.Float32BufferAttribute([a, b, c, a, c, d].flatMap((v) => [v.x, v.y, v.z]), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 2, 3, 4, 5].flatMap(() => [n.x, n.y, n.z]), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1], 2));
  return g;
};

/** Triangle a,b,c counter-clockwise seen from its front. */
export const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => {
  const g = new THREE.BufferGeometry();
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
  g.setAttribute("position", new THREE.Float32BufferAttribute([a, b, c].flatMap((v) => [v.x, v.y, v.z]), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 2].flatMap(() => [n.x, n.y, n.z]), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2));
  return g;
};

/** Axis-aligned box from min to max with world-scale tiled UVs (tile = 0 uses 1x1 per face). */
export const boxGeo = (min: THREE.Vector3, max: THREE.Vector3, tile = 0, bottom = false) => {
  const [x0, y0, z0] = [min.x, min.y, min.z];
  const [x1, y1, z1] = [max.x, max.y, max.z];
  const t = (a: number) => (tile ? a / tile : 1);
  const w = x1 - x0;
  const h = y1 - y0;
  const d = z1 - z0;
  const faces = [
    quad(V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1), t(w), t(h)),
    quad(V(x1, y0, z0), V(x0, y0, z0), V(x0, y1, z0), V(x1, y1, z0), t(w), t(h)),
    quad(V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z1), V(x0, y1, z0), t(d), t(h)),
    quad(V(x1, y0, z1), V(x1, y0, z0), V(x1, y1, z0), V(x1, y1, z1), t(d), t(h)),
    quad(V(x0, y1, z1), V(x1, y1, z1), V(x1, y1, z0), V(x0, y1, z0), t(w), t(d)),
  ];
  if (bottom) faces.push(quad(V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1), t(w), t(d)));
  return mergeGeometries(faces, false);
};

/** Horizontal upward-facing quad from (x0,z0) to (x1,z1) at height y. */
export const quadUp = (x0: number, x1: number, z0: number, z1: number, u = 1, v = 1, y = 0) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute(
    "position",
    new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3),
  );
  g.setAttribute(
    "normal",
    new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3),
  );
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
};

/**
 * Projects world-space box/triplanar UVs onto a geometry using its positions and normals.
 * Dominant normal axis selects the planar projection:
 *   |nx| dominant -> (z, y) / tile
 *   |ny| dominant -> (x, z) / tile
 *   |nz| dominant -> (x, y) / tile
 */
export function projectBoxUV(geo: THREE.BufferGeometry, tile = 2): THREE.BufferGeometry {
  const pos = geo.attributes.position;
  if (!pos) return geo;
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const nor = geo.attributes.normal;
  const n = pos.count;
  const inv = tile > 0 ? 1 / tile : 0.5;
  const uv = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const ax = Math.abs(nor.getX(i)), ay = Math.abs(nor.getY(i)), az = Math.abs(nor.getZ(i));
    if (ax >= ay && ax >= az) {
      uv[i * 2] = z * inv;
      uv[i * 2 + 1] = y * inv;
    } else if (ay >= ax && ay >= az) {
      uv[i * 2] = x * inv;
      uv[i * 2 + 1] = z * inv;
    } else {
      uv[i * 2] = x * inv;
      uv[i * 2 + 1] = y * inv;
    }
  }
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return geo;
}

/**
 * Bakes subtle vertical ground-contact ambient occlusion into vertex colors so walls,
 * rocks, and props darken slightly where they meet `groundY`.
 */
export function applyGroundAO(
  geo: THREE.BufferGeometry,
  groundY = 0,
  height = 0.55,
  minAO = 0.78,
): THREE.BufferGeometry {
  const pos = geo.attributes.position;
  if (!pos) return geo;
  const n = pos.count;
  const col = new Float32Array(n * 3);
  const h = Math.max(height, 1e-4);
  for (let i = 0; i < n; i++) {
    const dy = Math.max(0, Math.min(1, (pos.getY(i) - groundY) / h));
    const s = dy * dy * (3 - 2 * dy);
    const v = minAO + (1 - minAO) * s;
    col[i * 3] = v;
    col[i * 3 + 1] = v;
    col[i * 3 + 2] = v;
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  return geo;
}

export type GroundAOOpts = { groundY?: number; height?: number; min?: number };

export type BatchAddOpts = {
  tr?: (g: THREE.BufferGeometry) => THREE.BufferGeometry;
  uvMode?: "preserve" | "world";
  tile?: number;
  ao?: GroundAOOpts | false;
};

const fillWhiteColors = (geo: THREE.BufferGeometry) => {
  const count = geo.attributes.position.count;
  const arr = new Float32Array(count * 3);
  arr.fill(1);
  geo.setAttribute("color", new THREE.Float32BufferAttribute(arr, 3));
};

/**
 * Collects geometries by material, preserves or projects world-tiled UVs, optionally bakes
 * ground-contact vertex AO, normalizes attributes, and merges into one Mesh per material.
 */
export class Batch {
  buckets = new Map<THREE.Material, THREE.BufferGeometry[]>();

  add(
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    opts?: BatchAddOpts | ((g: THREE.BufferGeometry) => THREE.BufferGeometry),
  ) {
    const o: BatchAddOpts = typeof opts === "function" ? { tr: opts } : opts ?? {};
    const cloned = geo.clone();
    const transformed = o.tr ? o.tr(cloned) : cloned;
    const src = transformed.index ? transformed.toNonIndexed() : transformed;

    const x = new THREE.BufferGeometry();
    x.setAttribute("position", f32(src.attributes.position));
    if (src.attributes.normal) {
      x.setAttribute("normal", f32(src.attributes.normal));
    } else {
      x.computeVertexNormals();
    }

    const mode = o.uvMode ?? (o.tile !== undefined ? "world" : "preserve");
    if (mode === "world") {
      projectBoxUV(x, o.tile ?? 2);
    } else if (src.attributes.uv) {
      x.setAttribute("uv", f32(src.attributes.uv));
    } else {
      x.setAttribute(
        "uv",
        new THREE.Float32BufferAttribute(new Float32Array(src.attributes.position.count * 2), 2),
      );
    }

    if (o.ao) {
      applyGroundAO(x, o.ao.groundY ?? 0, o.ao.height ?? 0.55, o.ao.min ?? 0.78);
    } else if (src.attributes.color) {
      x.setAttribute("color", f32(src.attributes.color));
    }

    const list = this.buckets.get(mat) ?? [];
    list.push(x);
    this.buckets.set(mat, list);
  }

  box(
    mat: THREE.Material,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    ry = 0,
    rz = 0,
    opts: BatchAddOpts = {},
  ) {
    this.add(new THREE.BoxGeometry(w, h, d), mat, {
      uvMode: opts.uvMode ?? "world",
      tile: opts.tile ?? 2,
      ao: opts.ao,
      tr: (g) => {
        if (rz) g.rotateZ(rz);
        if (ry) g.rotateY(ry);
        g.translate(x, y, z);
        return opts.tr ? opts.tr(g) : g;
      },
    });
  }

  cyl(
    mat: THREE.Material,
    r0: number,
    r1: number,
    h: number,
    x: number,
    y: number,
    z: number,
    seg = 10,
    rx = 0,
    rz = 0,
    ry = 0,
    opts: BatchAddOpts = {},
  ) {
    this.add(new THREE.CylinderGeometry(r0, r1, h, seg), mat, {
      uvMode: opts.uvMode ?? "world",
      tile: opts.tile ?? 2,
      ao: opts.ao,
      tr: (g) => {
        if (rx) g.rotateX(rx);
        if (rz) g.rotateZ(rz);
        if (ry) g.rotateY(ry);
        g.translate(x, y, z);
        return opts.tr ? opts.tr(g) : g;
      },
    });
  }

  cone(
    mat: THREE.Material,
    r: number,
    h: number,
    x: number,
    y: number,
    z: number,
    seg = 9,
    rx = 0,
    rz = 0,
    opts: BatchAddOpts = {},
  ) {
    this.add(new THREE.ConeGeometry(r, h, seg), mat, {
      uvMode: opts.uvMode ?? "world",
      tile: opts.tile ?? 2,
      ao: opts.ao,
      tr: (g) => {
        if (rx) g.rotateX(rx);
        if (rz) g.rotateZ(rz);
        g.translate(x, y, z);
        return opts.tr ? opts.tr(g) : g;
      },
    });
  }

  sph(
    mat: THREE.Material,
    r: number,
    x: number,
    y: number,
    z: number,
    sx = 1,
    sy = 1,
    sz = 1,
    seg = 10,
    opts: BatchAddOpts = {},
  ) {
    this.add(new THREE.SphereGeometry(r, seg, Math.max(6, Math.round(seg * 0.7))), mat, {
      uvMode: opts.uvMode ?? "world",
      tile: opts.tile ?? 2,
      ao: opts.ao,
      tr: (g) => {
        g.scale(sx, sy, sz).translate(x, y, z);
        return opts.tr ? opts.tr(g) : g;
      },
    });
  }

  addObject(
    obj: THREE.Object3D,
    matrix: THREE.Matrix4,
    recolor?: (m: THREE.Material) => THREE.Material,
  ) {
    obj.updateMatrixWorld(true);
    obj.traverse((c) => {
      const mesh = c as THREE.Mesh;
      if (!mesh.isMesh) return;
      const srcMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      const mat = recolor ? recolor(srcMat) : srcMat;
      const m = new THREE.Matrix4().multiplyMatrices(matrix, mesh.matrixWorld);
      this.add(mesh.geometry, mat, {
        uvMode: "preserve",
        tr: (g) => g.applyMatrix4(m),
      });
    });
  }

  flush(
    parent: THREE.Object3D,
    opts: { castShadow?: boolean; receiveShadow?: boolean } = {},
  ): number {
    const { castShadow = true, receiveShadow = true } = opts;
    let n = 0;
    for (const [mat, list] of this.buckets) {
      if (list.length === 0) continue;
      const needsColors = mat.vertexColors || list.some((g) => Boolean(g.attributes.color));
      if (needsColors) {
        for (const g of list) {
          if (!g.attributes.color) fillWhiteColors(g);
        }
        if (!mat.vertexColors) {
          mat.vertexColors = true;
          mat.needsUpdate = true;
        }
      }
      const merged = mergeGeometries(list, false);
      if (!merged) continue;
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = castShadow;
      mesh.receiveShadow = receiveShadow;
      mesh.matrixAutoUpdate = false;
      parent.add(mesh);
      n++;
    }
    this.buckets.clear();
    return n;
  }
}
