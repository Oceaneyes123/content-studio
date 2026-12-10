import * as THREE from "three";

export interface PracticalLightSample {
  pos: THREE.Vector3;
  color: THREE.Color;
  intensity: number;
  distance: number;
}

export interface CardShadeUniforms {
  uAmbient: { value: THREE.Color };
  uSunCol: { value: THREE.Color };
  uRimCol: { value: THREE.Color };
  uLight2D: { value: THREE.Vector2 };
  uRimStrength: { value: number };
  uPracticalColor: { value: THREE.Color };
  uPracticalMix: { value: number };
}

/**
 * Creates a stylized 2D character billboard material that integrates naturally
 * into 3D exteriors, moody interiors, and lantern-lit night scenes:
 *  - Preserves bold black ink strokes (< 0.14 luma stays crisp ink!)
 *  - Applies screen-space directional key/shadow warmth across card UVs
 *  - Mixes warm local practical PointLight/SpotLight illumination based on 3D proximity
 *  - Adds a subtle top/side rim highlight on lit interior edges near silhouette
 */
export function makeCardMaterial(): {
  material: THREE.MeshBasicMaterial;
  uniforms: CardShadeUniforms;
} {
  const uniforms: CardShadeUniforms = {
    uAmbient: { value: new THREE.Color("#e2d6ca") },
    uSunCol: { value: new THREE.Color("#fff5e4") },
    uRimCol: { value: new THREE.Color("#ffd27d") },
    uLight2D: { value: new THREE.Vector2(0.6, 0.7) },
    uRimStrength: { value: 0.25 },
    uPracticalColor: { value: new THREE.Color("#ffbe6b") },
    uPracticalMix: { value: 0.0 },
  };

  const material = new THREE.MeshBasicMaterial({
    transparent: false,
    alphaTest: 0.5,
    depthWrite: true,
    depthTest: true,
    side: THREE.DoubleSide,
    toneMapped: true,
  });
  material.userData.noBatch = true;

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader =
      `
      uniform vec3 uAmbient;
      uniform vec3 uSunCol;
      uniform vec3 uRimCol;
      uniform vec2 uLight2D;
      uniform float uRimStrength;
      uniform vec3 uPracticalColor;
      uniform float uPracticalMix;
      ` +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `
        #include <map_fragment>
        #ifdef USE_MAP
          float inkLuma = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
          // Keep black cartoon ink outlines deep & un-washed by lighting
          float fillMask = smoothstep(0.06, 0.22, inkLuma);
          vec2 centeredUv = (vMapUv - vec2(0.5, 0.48)) * 2.0;
          float keyDot = clamp(dot(centeredUv, normalize(uLight2D + vec2(1e-4))) * 0.5 + 0.5, 0.0, 1.0);
          float celKey = smoothstep(0.28, 0.72, keyDot);
          vec3 envTint = mix(uAmbient, uSunCol, celKey);
          // Warm practical light wrap (pendant lamps, glowing parol, hearth)
          envTint = mix(envTint, envTint * 0.55 + uPracticalColor * 0.78, clamp(uPracticalMix, 0.0, 0.85));
          // Subtle directional rim highlight near upper/lit side of fills
          float rimBand = smoothstep(0.35, 0.92, keyDot) * smoothstep(0.2, 0.85, vMapUv.y) * uRimStrength;
          vec3 litFill = diffuseColor.rgb * envTint + uRimCol * (rimBand * 0.14);
          diffuseColor.rgb = mix(diffuseColor.rgb, litFill, fillMask);
        #endif
        `
      );
  };
  material.customProgramCacheKey = () => "studio-card-material-v2";

  return { material, uniforms };
}

const _pCol = new THREE.Color();
const _accum = new THREE.Color();

/** Computes 3D practical-light proximity warmth + screen-space key vector for an actor card. */
export function updateCardLighting(
  uniforms: CardShadeUniforms,
  actorWorldPos: THREE.Vector3,
  camera: THREE.Camera,
  sunWorldDir: THREE.Vector3,
  ambientHex: string,
  sunHex: string,
  rimHex: string,
  rimStrength: number,
  practicals: PracticalLightSample[]
): void {
  uniforms.uAmbient.value.set(ambientHex);
  uniforms.uSunCol.value.set(sunHex);
  uniforms.uRimCol.value.set(rimHex);
  uniforms.uRimStrength.value = rimStrength;

  // Transform world sun direction into camera view space (X = screen right, Y = screen up)
  const vSun = sunWorldDir.clone().transformDirection(camera.matrixWorldInverse);
  const lx = vSun.x;
  const ly = Math.max(0.2, vSun.y);
  const len = Math.hypot(lx, ly) || 1;
  uniforms.uLight2D.value.set(lx / len, ly / len);

  // Sum practical point/spot lights affecting this actor
  let totalW = 0;
  _accum.setRGB(0, 0, 0);
  for (let i = 0; i < practicals.length; i++) {
    const p = practicals[i];
    const d = actorWorldPos.distanceTo(p.pos);
    if (d < p.distance && p.intensity > 0.01) {
      const atten = Math.pow(Math.max(0, 1 - d / p.distance), 1.6) * Math.min(1.2, p.intensity * 0.45);
      _pCol.copy(p.color).multiplyScalar(atten);
      _accum.add(_pCol);
      totalW += atten;
    }
  }
  if (totalW > 0.005) {
    uniforms.uPracticalColor.value.copy(_accum).multiplyScalar(1 / Math.max(totalW, 0.35));
    uniforms.uPracticalMix.value = Math.min(0.75, totalW);
  } else {
    uniforms.uPracticalMix.value = 0;
  }
}
