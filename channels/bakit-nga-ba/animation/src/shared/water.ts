// Animated stylized depression-angle water shader (textures.md 5.2 #4) compatible with two-tone shadows
// and PBR-Neutral tone mapping (via untone). Includes dual-scale ripples, glints, and optional edge foam.
import * as THREE from "three";
import { LOOK, type LightMode } from "./lights";
import { waterNear, waterFar } from "./paint";
import { LFB, untone } from "./shade";

export type WaterUniforms = {
  wNearC: { value: THREE.Color };
  wMidC: { value: THREE.Color };
  wFarC: { value: THREE.Color };
  wCrest: { value: THREE.Color };
  wTrough: { value: THREE.Color };
  wGlint: { value: THREE.Color };
  wShade: { value: THREE.Vector3 };
  wNearTex: { value: THREE.Texture };
  wFarTex: { value: THREE.Texture };
  wTime: { value: number };
  wFlow: { value: THREE.Vector2 };
  wNearTile: { value: number };
  wFarTile: { value: number };
  wFoamStrength: { value: number };
};

export type WaterOptions = {
  opacity?: number;
  foamStrength?: number;
  flowSpeed?: [number, number];
  nearTile?: number;
  farTile?: number;
  customProgramKey?: string;
};

export type WaterHandle = {
  material: THREE.MeshLambertMaterial;
  uniforms: WaterUniforms;
  update: (mode: LightMode, time: number) => void;
  dispose: () => void;
};

const WATER_DECL = /* glsl */ `#include <common>
varying vec3 vWP;
varying vec2 vWaterUv;
uniform vec3 wNearC, wMidC, wFarC, wCrest, wTrough, wGlint, wShade;
uniform sampler2D wNearTex, wFarTex;
uniform float wTime, wNearTile, wFarTile, wFoamStrength;
uniform vec2 wFlow;`;

const WATER_COL = /* glsl */ `
  vec3 wV = vWP - cameraPosition;
  float wd = length(wV);
  float wDep = asin(clamp(-wV.y / max(wd, 1e-4), 0.0, 1.0));
  float wf = 1.0 - smoothstep(0.0, 0.42, wDep);
  vec3 wc = mix(mix(wNearC, wMidC, smoothstep(0.0, 0.55, wf)), wFarC, smoothstep(0.55, 1.0, wf));
  vec2 wp = vWP.xz + wFlow * wTime;
  vec4 mk = mix(
    texture2D(wNearTex, wp / max(wNearTile, 0.5)),
    texture2D(wFarTex, wp / max(wFarTile, 1.0) + 0.37),
    smoothstep(25.0, 90.0, wd)
  );
  wc = mix(wc, wTrough, mk.g * 0.6);
  wc = mix(wc, wCrest, mk.r * 0.7);
  wc = mix(wc, wGlint, mk.b * (0.3 + 0.5 * wf));
  if (wFoamStrength > 0.001) {
    float edgeDist = min(min(vWaterUv.x, 1.0 - vWaterUv.x), min(vWaterUv.y, 1.0 - vWaterUv.y));
    float wave = 0.012 * sin(vWP.x * 1.4 + wTime * 2.2) * cos(vWP.z * 1.1 - wTime * 1.7);
    float foam = (1.0 - smoothstep(0.0, 0.045, edgeDist + wave)) * wFoamStrength;
    wc = mix(wc, wGlint, clamp(foam, 0.0, 1.0));
  }
  diffuseColor.rgb = wc;`;

/**
 * Creates a stylized animated water material whose colors match `LOOK[mode].water` on screen.
 */
export function createWaterMaterial(opts: WaterOptions = {}): WaterHandle {
  const {
    opacity = 0.94,
    foamStrength = 0,
    flowSpeed = [0.35, 0.08],
    nearTile = 8,
    farTile = 40,
    customProgramKey = "sharedWater1",
  } = opts;

  const wNear = waterNear();
  const wFar = waterFar();
  for (const t of [wNear, wFar]) {
    t.colorSpace = THREE.NoColorSpace;
    t.anisotropy = 16;
    t.needsUpdate = true;
  }

  const uniforms: WaterUniforms = {
    wNearC: { value: new THREE.Color() },
    wMidC: { value: new THREE.Color() },
    wFarC: { value: new THREE.Color() },
    wCrest: { value: new THREE.Color() },
    wTrough: { value: new THREE.Color() },
    wGlint: { value: new THREE.Color() },
    wShade: { value: new THREE.Vector3(0.5, 0.56, 0.72) },
    wNearTex: { value: wNear },
    wFarTex: { value: wFar },
    wTime: { value: 0 },
    wFlow: { value: new THREE.Vector2(flowSpeed[0], flowSpeed[1]) },
    wNearTile: { value: nearTile },
    wFarTile: { value: farTile },
    wFoamStrength: { value: foamStrength },
  };

  const material = new THREE.MeshLambertMaterial({
    color: 0xffffff,
    transparent: opacity < 0.999,
    opacity,
  });

  material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWP;\nvarying vec2 vWaterUv;")
      .replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvWaterUv = uv;",
      );
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", WATER_DECL)
      .replace("#include <map_fragment>", WATER_COL)
      .replace("#include <lights_fragment_begin>", "float sunVis = 1.0;\n" + LFB)
      .replace(
        "#include <lights_fragment_end>",
        "#include <lights_fragment_end>\n  reflectedLight.directDiffuse = diffuseColor.rgb * mix(wShade, vec3(1.0), sunVis);\n  reflectedLight.indirectDiffuse = vec3(0.0);",
      );
  };
  material.customProgramCacheKey = () => customProgramKey;

  const update = (mode: LightMode, time: number) => {
    const wc = LOOK[mode].water;
    untone(wc.near, uniforms.wNearC.value);
    untone(wc.mid, uniforms.wMidC.value);
    untone(wc.far, uniforms.wFarC.value);
    untone(wc.crest, uniforms.wCrest.value);
    untone(wc.trough, uniforms.wTrough.value);
    untone(wc.glint, uniforms.wGlint.value);
    uniforms.wShade.value.set(...wc.shade);
    uniforms.wTime.value = time;
  };

  update("day", 0);

  return {
    material,
    uniforms,
    update,
    dispose: () => {
      material.dispose();
    },
  };
}

/** Convenience helper creating a horizontal water plane mesh + handle. */
export function createWaterPlane(
  w: number,
  d: number,
  x: number,
  y: number,
  z: number,
  opts: WaterOptions = {},
): { mesh: THREE.Mesh; water: WaterHandle } {
  const water = createWaterMaterial(opts);
  const geo = new THREE.PlaneGeometry(w, d);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, water.material);
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  return { mesh, water };
}
