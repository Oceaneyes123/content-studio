import * as THREE from "three";
import { NOINK } from "../post/ink";
import { LiveActorInstance } from "../choreo/timeline";

export type FxGlyphKind =
  | "exclaim"
  | "question"
  | "ha"
  | "sparkle"
  | "musicNote"
  | "electricSpark";

export interface FxCueSpec {
  id: string;
  setId: string;
  kind: FxGlyphKind;
  startSec: number;
  endSec: number;
  /** Attach relative to an actor's head, a 3D set socket, or a world coordinate */
  actorId?: string;
  socketId?: string;
  worldPos?: [number, number, number];
  offset?: [number, number, number];
  scale?: number;
}

export interface ConfettiEmitterSpec {
  setId: string;
  startSec: number;
  endSec: number;
  origin: [number, number, number];
  spreadX: number;
  spreadZ: number;
  count?: number;
}

const INK = "#161219";

function makeGlyphTexture(kind: FxGlyphKind): THREE.CanvasTexture {
  const S = 256;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const g = c.getContext("2d")!;
  g.clearRect(0, 0, S, S);
  g.lineJoin = "round";
  g.lineCap = "round";

  const cx = S / 2;
  const cy = S / 2;

  if (kind === "exclaim") {
    g.fillStyle = "#ff4d4d";
    g.strokeStyle = INK;
    g.lineWidth = 14;
    g.beginPath();
    g.moveTo(cx - 22, 34);
    g.lineTo(cx + 22, 34);
    g.lineTo(cx + 12, 152);
    g.lineTo(cx - 12, 152);
    g.closePath();
    g.fill();
    g.stroke();

    g.beginPath();
    g.arc(cx, 198, 19, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  } else if (kind === "question") {
    g.font = "900 185px 'Montserrat', 'Arial Rounded MT Bold', sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.strokeStyle = INK;
    g.lineWidth = 24;
    g.strokeText("?", cx, cy + 8);
    g.fillStyle = "#ffd23f";
    g.fillText("?", cx, cy + 8);
  } else if (kind === "ha") {
    g.save();
    g.translate(cx, cy);
    g.rotate(-0.12);
    g.font = "900 112px 'Montserrat', 'Arial Rounded MT Bold', sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.strokeStyle = INK;
    g.lineWidth = 22;
    g.strokeText("HA!", 0, 0);
    g.fillStyle = "#fff75e";
    g.fillText("HA!", 0, 0);
    g.restore();
  } else if (kind === "sparkle") {
    // Crisp 4-point cartoon star burst
    g.fillStyle = "#ffe45e";
    g.strokeStyle = INK;
    g.lineWidth = 12;
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const r = i % 2 === 0 ? 96 : 26;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
    g.fill();
    g.stroke();
  } else if (kind === "musicNote") {
    g.fillStyle = "#5ce1e6";
    g.strokeStyle = INK;
    g.lineWidth = 13;
    g.beginPath();
    g.ellipse(cx - 28, cy + 48, 28, 20, -0.3, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(cx - 4, cy + 42);
    g.lineTo(cx - 4, cy - 64);
    g.lineTo(cx + 56, cy - 48);
    g.lineTo(cx + 56, cy - 20);
    g.lineTo(cx - 4, cy - 36);
    g.closePath();
    g.fill();
    g.stroke();
  } else if (kind === "electricSpark") {
    // 8-ray electric contact burst
    g.fillStyle = "#fff37a";
    g.strokeStyle = INK;
    g.lineWidth = 10;
    g.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      const r = i % 2 === 0 ? 104 : 34;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
    g.fill();
    g.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export class FxStage {
  private glyphTex = new Map<FxGlyphKind, THREE.CanvasTexture>();
  private cueMeshes: { cue: FxCueSpec; mesh: THREE.Mesh }[] = [];

  constructor(sceneRoot: THREE.Object3D, cues: FxCueSpec[]) {
    const geo = new THREE.PlaneGeometry(1, 1);
    for (const cue of cues) {
      let tex = this.glyphTex.get(cue.kind);
      if (!tex) {
        tex = makeGlyphTexture(cue.kind);
        this.glyphTex.set(cue.kind, tex);
      }
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: false,
        alphaTest: 0.45,
        depthWrite: true,
        depthTest: true,
        side: THREE.DoubleSide,
        toneMapped: false,
      });
      mat.userData.noBatch = true;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.layers.set(NOINK);
      mesh.visible = false;
      sceneRoot.add(mesh);
      this.cueMeshes.push({ cue, mesh });
    }
  }

  updateFrame(
    activeSetId: string,
    portalSetId: string | undefined,
    tSec: number,
    camera: THREE.Camera,
    actors: LiveActorInstance[],
    sockets: Record<string, THREE.Object3D>
  ): void {
    const _pos = new THREE.Vector3();

    for (const { cue, mesh } of this.cueMeshes) {
      const inSet = cue.setId === activeSetId || cue.setId === portalSetId;
      const active = inSet && tSec >= cue.startSec && tSec <= cue.endSec;
      mesh.visible = active;
      if (!active) continue;

      if (cue.actorId) {
        const act = actors.find((a) => a.spec.character.id === cue.actorId);
        if (act) _pos.copy(act.headWorldPos).add(new THREE.Vector3(0.28, 0.36, 0));
      } else if (cue.socketId && sockets[cue.socketId]) {
        sockets[cue.socketId].getWorldPosition(_pos);
      } else if (cue.worldPos) {
        _pos.set(...cue.worldPos);
      }

      if (cue.offset) {
        _pos.x += cue.offset[0];
        _pos.y += cue.offset[1];
        _pos.z += cue.offset[2];
      }

      // Snappy 5-frame elastic pop-in + gentle float + 4-frame pop-out
      const elapsed = tSec - cue.startSec;
      const rem = cue.endSec - tSec;
      let pop = 1.0;
      if (elapsed < 0.16) {
        const u = elapsed / 0.16;
        pop = u < 0.65 ? (u / 0.65) * 1.24 : 1.24 - ((u - 0.65) / 0.35) * 0.24;
      } else if (rem < 0.12) {
        pop = Math.max(0.01, rem / 0.12);
      }

      _pos.y += Math.sin(elapsed * 8.0) * 0.035;
      mesh.position.copy(_pos);
      mesh.quaternion.copy(camera.quaternion);
      const s = (cue.scale ?? 0.52) * pop;
      mesh.scale.set(s, s, 1);
    }
  }

  dispose(): void {
    for (const t of this.glyphTex.values()) t.dispose();
    this.glyphTex.clear();
  }
}

/**
 * Adds a soft depth-friendly volumetric light cone (for interior pendant lamps or window shafts)
 * placed on NOINK so InkPass never outlines the light beam!
 */
export function makeLightConeMesh(
  topRadius: number,
  bottomRadius: number,
  height: number,
  colorHex = "#ffd88a",
  opacity = 0.13
): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(topRadius, bottomRadius, height, 20, 1, true);
  geo.translate(0, -height / 2, 0);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
    },
    vertexShader: `
      varying vec2 vUvCone;
      varying vec3 vNormView;
      void main() {
        vUvCone = uv;
        vNormView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUvCone;
      varying vec3 vNormView;
      void main() {
        float edgeSoft = pow(abs(vNormView.z), 1.35);
        float vFade = smoothstep(0.0, 0.88, vUvCone.y) * (1.0 - smoothstep(0.86, 1.0, vUvCone.y));
        gl_FragColor = vec4(uColor, uOpacity * edgeSoft * vFade);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.layers.set(NOINK);
  mesh.userData.noBatch = true;
  return mesh;
}
