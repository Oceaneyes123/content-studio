import * as THREE from "three";
import { NOINK } from "../post/ink";
import { LightPreset, resolveLightPreset, LightPresetName } from "../lighting/presets";
import { PracticalLightSample } from "../lighting/CardMaterial";

export interface StageSetHandle {
  id: string;
  group: THREE.Group;
  practicals: PracticalLightSample[];
  /** Optional per-frame hook for set-specific moving parts (spinning wheels, flashing bulbs, fans) */
  onTick?: (tSec: number, frame: number) => void;
  /** World-space named sockets exposed for character PropSocket IK & camera tracking */
  sockets: Record<string, THREE.Object3D>;
}

/**
 * Manages the sky dome, directional sun with focus-fitted 4096x4096 shadow frustum,
 * hemisphere/ambient fill, fog, and lazy/scoped StageSet visibility so each set can
 * be richly detailed without paying polygon/shadow cost for inactive sets.
 */
export class WorldStage {
  readonly root: THREE.Group;
  readonly sun: THREE.DirectionalLight;
  readonly hemi: THREE.HemisphereLight;
  readonly ambient: THREE.AmbientLight;
  readonly fog: THREE.Fog;
  readonly skyUniforms: {
    uTop: { value: THREE.Color };
    uHorizon: { value: THREE.Color };
    uBottom: { value: THREE.Color };
  };
  readonly sets = new Map<string, StageSetHandle>();
  readonly sunDirWorld = new THREE.Vector3(0.5, 0.7, 0.4);
  currentLightPreset!: LightPreset;

  constructor() {
    this.root = new THREE.Group();
    this.fog = new THREE.Fog("#b8e1ff", 35, 130);

    // Painterly 3-stop sky dome on NOINK layer
    this.skyUniforms = {
      uTop: { value: new THREE.Color("#3a92e6") },
      uHorizon: { value: new THREE.Color("#9ed6ff") },
      uBottom: { value: new THREE.Color("#dff2ff") },
    };
    const skyGeo = new THREE.SphereGeometry(420, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: this.skyUniforms,
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uHorizon;
        uniform vec3 uBottom;
        varying vec3 vDir;
        void main() {
          float h = vDir.y;
          vec3 col = h >= 0.0
            ? mix(uHorizon, uTop, pow(clamp(h, 0.0, 1.0), 0.58))
            : mix(uHorizon, uBottom, clamp(-h * 3.0, 0.0, 1.0));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const skyMesh = new THREE.Mesh(skyGeo, skyMat);
    skyMesh.layers.set(NOINK);
    skyMesh.frustumCulled = false;
    this.root.add(skyMesh);

    // Focus-fitted 4096x4096 directional key light
    this.sun = new THREE.DirectionalLight("#fff4dc", 2.2);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    this.sun.shadow.bias = -0.00035;
    this.sun.shadow.normalBias = 0.022;
    this.sun.shadow.camera.near = 2;
    this.sun.shadow.camera.far = 150;
    this.root.add(this.sun);
    this.root.add(this.sun.target);

    this.hemi = new THREE.HemisphereLight("#9bd2ff", "#c99f72", 0.85);
    this.root.add(this.hemi);

    this.ambient = new THREE.AmbientLight("#fff8ee", 0.35);
    this.root.add(this.ambient);

    this.applyPreset("bright_day");
  }

  registerSet(set: StageSetHandle): void {
    this.sets.set(set.id, set);
    this.root.add(set.group);
  }

  applyPreset(a: LightPresetName, b?: LightPresetName, blend = 0): LightPreset {
    const p = resolveLightPreset(a, b, blend);
    this.currentLightPreset = p;
    this.skyUniforms.uTop.value.set(p.skyTop);
    this.skyUniforms.uHorizon.value.set(p.skyHorizon);
    this.skyUniforms.uBottom.value.set(p.skyBottom);

    this.fog.color.set(p.fogColor);
    this.fog.near = p.fogNear;
    this.fog.far = p.fogFar;

    this.sun.color.set(p.sunColor);
    this.sun.intensity = p.sunIntensity;
    this.sun.castShadow = p.castSunShadow;
    this.sunDirWorld.set(p.sunDir[0], p.sunDir[1], p.sunDir[2]).normalize();

    this.hemi.color.set(p.hemiSky);
    this.hemi.groundColor.set(p.hemiGround);
    this.hemi.intensity = p.hemiIntensity;

    this.ambient.color.set(p.ambientColor);
    this.ambient.intensity = p.ambientIntensity;
    return p;
  }

  /** Updates active StageSet visibility, focus-fitted shadow frustum, and set animations. */
  updateFrame(
    activeSetId: string,
    portalSetId: string | undefined,
    focusTarget: THREE.Vector3,
    focusDist: number,
    tSec: number,
    frame: number
  ): PracticalLightSample[] {
    const activePracticals: PracticalLightSample[] = [];
    for (const [id, set] of this.sets) {
      const vis = id === activeSetId || id === portalSetId;
      set.group.visible = vis;
      if (vis) {
        set.onTick?.(tSec, frame);
        activePracticals.push(...set.practicals);
      }
    }

    // Focus-fitted directional shadow box so close-up inserts have razor-sharp shadows
    const span = Math.max(7, Math.min(34, focusDist * 1.15));
    const sc = this.sun.shadow.camera;
    if (Math.abs(sc.right - span) > 0.25) {
      sc.left = -span;
      sc.right = span;
      sc.top = span;
      sc.bottom = -span;
      sc.updateProjectionMatrix();
    }
    this.sun.target.position.copy(focusTarget);
    this.sun.position.copy(focusTarget).addScaledVector(this.sunDirWorld, 65);
    this.sun.target.updateMatrixWorld();

    return activePracticals;
  }

  dispose(): void {
    this.root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.geometry?.dispose();
      }
    });
  }
}
