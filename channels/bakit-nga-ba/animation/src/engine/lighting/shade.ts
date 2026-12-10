import * as THREE from "three";

/** Shared global wind uniform automatically ticked by SceneComposer each frame. */
export const WIND = {
  uWindTime: { value: 0 },
};

let _toonRamp3: THREE.DataTexture | null = null;

function getToonRamp3(): THREE.DataTexture {
  if (_toonRamp3) return _toonRamp3;
  // Crisp 3-band cel shading: shadow (128), midtone (205), lit highlight (255)
  const data = new Uint8Array([
    126, 126, 126, 255,
    204, 204, 204, 255,
    255, 255, 255, 255,
  ]);
  const t = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  t.minFilter = THREE.NearestFilter;
  t.magFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  _toonRamp3 = t;
  return t;
}

export interface ToonOptions {
  color?: string;
  map?: THREE.Texture;
  blotch?: number;
  emissive?: string;
  emissiveIntensity?: number;
  side?: THREE.Side;
  windAmp?: number;
  windHeight?: number;
}

/**
 * Builds a stylized cel-shaded MeshToonMaterial with:
 *  - 3-band nearest-neighbor gradient ramp (works with Directional + Point + Spot lights!)
 *  - Dual-scale world-space FBM painterly blotchiness so flat walls feel hand-painted
 *  - Irradiance ceiling clamp (prevents overlapping practical PointLights from blowing out bloom)
 *  - Optional deterministic vertex wind sway driven by WIND.uWindTime
 */
export function makeToonMaterial(opts: ToonOptions = {}): THREE.MeshToonMaterial {
  const mat = new THREE.MeshToonMaterial({
    color: opts.color ?? "#ffffff",
    map: opts.map ?? null,
    gradientMap: getToonRamp3(),
    emissive: opts.emissive ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    side: opts.side ?? THREE.FrontSide,
  });

  const blotch = opts.blotch ?? 0.075;
  const windAmp = opts.windAmp ?? 0;
  const windH = opts.windHeight ?? 2.5;

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uBlotch = { value: blotch };
    shader.uniforms.uWindTime = WIND.uWindTime;
    shader.uniforms.uWindAmp = { value: windAmp };
    shader.uniforms.uWindH = { value: windH };

    shader.vertexShader =
      `
      varying vec3 vWorldPosToon;
      uniform float uWindTime;
      uniform float uWindAmp;
      uniform float uWindH;
      ` +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
        #include <begin_vertex>
        vec4 wpTmp = modelMatrix * vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          wpTmp = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
        #endif
        if (uWindAmp > 0.0001) {
          float hFactor = clamp(transformed.y / max(0.25, uWindH), 0.0, 1.4);
          float phase = wpTmp.x * 0.55 + wpTmp.z * 0.42 + uWindTime * 2.35;
          transformed.x += sin(phase) * uWindAmp * hFactor;
          transformed.z += cos(phase * 0.83) * uWindAmp * 0.65 * hFactor;
          wpTmp = modelMatrix * vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            wpTmp = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
          #endif
        }
        vWorldPosToon = wpTmp.xyz;
        `
      );

    shader.fragmentShader =
      `
      varying vec3 vWorldPosToon;
      uniform float uBlotch;
      float hash31Toon(vec3 p) {
        p = fract(p * 0.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }
      float noise3Toon(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash31Toon(i + vec3(0,0,0)), hash31Toon(i + vec3(1,0,0)), f.x),
              mix(hash31Toon(i + vec3(0,1,0)), hash31Toon(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash31Toon(i + vec3(0,0,1)), hash31Toon(i + vec3(1,0,1)), f.x),
              mix(hash31Toon(i + vec3(0,1,1)), hash31Toon(i + vec3(1,1,1)), f.x), f.y),
          f.z
        );
      }
      ` +
      shader.fragmentShader
        .replace(
          "#include <lights_fragment_end>",
          `
          #include <lights_fragment_end>
          // Clamp combined multi-light diffuse so practical PointLights + Sun never blow out white
          reflectedLight.directDiffuse = min(reflectedLight.directDiffuse, diffuseColor.rgb * 1.12);
          `
        )
        .replace(
          "#include <dithering_fragment>",
          `
          float nMacro = noise3Toon(vWorldPosToon * 0.42);
          float nMicro = noise3Toon(vWorldPosToon * 2.15);
          float paintVar = ((nMacro * 0.68 + nMicro * 0.32) - 0.5) * 2.0 * uBlotch;
          gl_FragColor.rgb *= (1.0 + paintVar);
          #include <dithering_fragment>
          `
        );
  };
  mat.customProgramCacheKey = () => `studio-toon-v2-${windAmp > 0 ? "wind" : "static"}`;
  if (windAmp > 0) mat.userData.hasWind = true;
  return mat;
}
