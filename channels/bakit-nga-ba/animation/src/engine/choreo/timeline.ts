import {cardContact, kneeDrop, posture,type BodyLanguage} from "../character/performance";
import {expressionAt, type Reaction} from "../character/expressions";
import * as THREE from "three";
import {
  CharacterIdentity,
  EvaluatedActorPose,
  ArmTarget2D,
  BrowPose,
  EyePose,
  MouthPose,
  CARD_SOLE_Y,
  computeTurnaround,
} from "../character/turnaround";
import {
  drawCharacterRig,
  rigMetrics2D,
  resolutionTierForDist,
  makeContactShadowTexture,
} from "../character/rig";
import { makeCardMaterial, updateCardLighting, PracticalLightSample } from "../lighting/CardMaterial";
import { NOINK } from "../post/ink";

export interface Waypoint {
  sec: number;
  pos: [number, number, number];
}

export type GestureType =
  | "idle"
  | "nod"
  | "shakeHead"
  | "pointUp"
  | "pointForward"
  | "tugSleeve"
  | "beckonWave"
  | "patSurface"
  | "crankSocket"
  | "applyTapeSocket"
  | "handOffProp"
  | "excitedHop"
  | "cheerHandsUp"
  | "highFive";

export interface ActionBeat {
  /** Start and end knee bend, from standing (0) to seated (1), over actionSec. */
  kneeBend?: [number, number];
  reaction?: Reaction;
  body?: BodyLanguage;
  startSec: number;
  endSec: number;
  gesture: GestureType;
  /** Physical action duration, independent of the expression/look window. Defaults to at most 0.9 s. */
  actionSec?: number;
  /** World-space point or named socket this character looks at (spectators face the spectacle!) */
  lookAt?: [number, number, number] | string;
  /** Optional named 3D socket in active StageSet that locks this actor's right/left hand via PropSocket IK! */
  rightHandSocket?: string;
  leftHandSocket?: string;
  heldPropRight?: ArmTarget2D["heldProp"];
  heldPropLeft?: ArmTarget2D["heldProp"];
  /** Shoulder-relative grip for a prop drawn directly in the card, not on set geometry. */
  rightArmTarget?: ArmTarget2D;
  brow?: BrowPose;
  eye?: EyePose;
  mouth?: MouthPose;
  sweatDrop?: boolean;
  /** Emits a synchronized event into events.json for automatic audio foley! */
  sfxCue?: string;
}

export interface ActorTrackSpec {
  character: CharacterIdentity;
  setId: string;
  /** Initial position & world facing yaw (0 = +Z, Math.PI = -Z away from default +Z camera) */
  initialPos: [number, number, number];
  initialYaw?: number;
  waypoints?: Waypoint[];
  performance?: boolean;
  /** Project prop contacts onto the billboard, accounting for depth and pose. */
  fitSockets?: boolean;
  beats: ActionBeat[];
}

function clamp01(x: number): number {
  return Math.max(0, Math.min(1, x));
}

function lerpAngle(a: number, b: number, t: number): number {
  let d = b - a;
  while (d <= -Math.PI) d += Math.PI * 2;
  while (d > Math.PI) d -= Math.PI * 2;
  return a + d * clamp01(t);
}

/** Snappy cartoon anticipation -> accent -> settle curve (12 Principles!). */
export function anticipationEnvelope(u: number): { main: number; squashY: number } {
  if (u < 0.16) {
    // 4-5 frame coil downward/backward before movement!
    const k = Math.sin((u / 0.16) * Math.PI);
    return { main: -0.18 * k, squashY: 1 - 0.08 * k };
  }
  if (u < 0.42) {
    // Fast snappy zip into extreme pose with slight stretch + overshoot
    const k = (u - 0.16) / 0.26;
    const ease = 1 - Math.pow(1 - k, 3);
    const stretch = Math.sin(k * Math.PI) * 0.09;
    return { main: ease * 1.08, squashY: 1 + stretch };
  }
  if (u < 0.58) {
    // Settle from 1.08 -> 1.00
    const k = (u - 0.42) / 0.16;
    return { main: 1.08 - 0.08 * k, squashY: 1 - 0.02 * Math.sin(k * Math.PI) };
  }
  if (u < 0.86) {
    // Readable hold!
    return { main: 1.0, squashY: 1.0 };
  }
  // Relax out
  const k = (u - 0.86) / 0.14;
  return { main: 1 - k * k, squashY: 1.0 };
}

/** Evaluate authored positions and facing without a procedural gait. */
function evaluateBlocking(
  initialPos: [number, number, number],
  initialYaw: number,
  waypoints: Waypoint[] | undefined,
  tSec: number
): { pos: THREE.Vector3; moveYaw: number | null; speed: number; traveled?: number } {
  if (!waypoints || waypoints.length === 0) {
    return {
      pos: new THREE.Vector3(...initialPos),
      moveYaw: null,
      speed: 0,
    };
  }

  const pts: Waypoint[] = [{ sec: 0, pos: initialPos }, ...waypoints];

  let traveled = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const segDx = b.pos[0] - a.pos[0];
    const segDy = b.pos[1] - a.pos[1];
    const segDz = b.pos[2] - a.pos[2];
    const segLen = Math.hypot(segDx, segDz);
    const dt = Math.max(0.001, b.sec - a.sec);

    if (tSec >= b.sec) {
      traveled += segLen;
      if (i === pts.length - 2) {
        return {
          pos: new THREE.Vector3(...b.pos),
          moveYaw: segLen > 0.05 ? Math.atan2(segDx, segDz) : initialYaw,
          speed: 0,
        };
      }
      continue;
    }

    if (tSec <= a.sec) {
      return {
        pos: new THREE.Vector3(...a.pos),
        moveYaw: null,
        speed: 0,
      };
    }

    const uRaw = (tSec - a.sec) / dt;
    const u = uRaw * uRaw * (3 - 2 * uRaw);
    const duDt = (6 * uRaw * (1 - uRaw)) / dt; // instantaneous derivative
    const instSpeed = segLen * duDt;

    return {
      pos: new THREE.Vector3(a.pos[0] + segDx * u, a.pos[1] + segDy * u, a.pos[2] + segDz * u),
      moveYaw: segLen > 0.04 ? Math.atan2(segDx, segDz) : null,
      speed: instSpeed, traveled: traveled + u*segLen,
    };
  }

  return {
    pos: new THREE.Vector3(...initialPos),
    moveYaw: null,
    speed: 0,
  };
}

/**
 * Projects a world-space prop socket into a wrist offset in the 600×1000 rig.
 */
function projectSocketToShoulder2D(
  socketWorldPos: THREE.Vector3,
  actorFootWorldPos: THREE.Vector3,
  actorHeightM: number,
  camera: THREE.Camera,
  shoulderRigX: number,
  shoulderRigY: number,
  mirrored: boolean
): { wristX: number; wristY: number } {
  const cardH = actorHeightM * 1.12;
  const cardW = cardH * 0.6;

  const camRight = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
  camRight.y = 0;
  if (camRight.lengthSq() < 1e-4) camRight.set(1, 0, 0);
  camRight.normalize();

  const rel = socketWorldPos.clone().sub(actorFootWorldPos);
  const localRightM = rel.dot(camRight);
  const localUpM = rel.y;

  const pxPerMeterX = 600 / cardW;
  const pxPerMeterY = 1000 / cardH;

  let canvasX = 300 + localRightM * pxPerMeterX;
  const canvasY = CARD_SOLE_Y - localUpM * pxPerMeterY;
  if (mirrored) {
    canvasX = 600 - canvasX;
  }

  return {
    wristX: canvasX - shoulderRigX,
    wristY: canvasY - shoulderRigY,
  };
}

export interface ActorTierSlot {
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
  lastCacheKey: string;
}

export interface LiveActorInstance {
  spec: ActorTrackSpec;
  root: THREE.Group;
  cardMesh: THREE.Mesh;
  shadowMesh: THREE.Mesh;
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
  tierSlots: Map<1 | 1.8 | 3, ActorTierSlot>;
  activeTier: 1 | 1.8 | 3 | null;
  lastCacheKey: string;
  worldPos: THREE.Vector3;
  headWorldPos: THREE.Vector3;
  lastSocketErrorPx: number;
}

function createTierSlot(tier: 1 | 1.8 | 3): ActorTierSlot {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(600 * tier);
  canvas.height = Math.round(1000 * tier);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  return { canvas, texture, lastCacheKey: "" };
}

/**
 * Studio Choreography Stage: evaluates all character tracks, character card views,
 * blink-cloaked expression transitions, prop socket wrist targets, and contact shadows.
 * Each actor owns an isolated CanvasTexture + pose cache key (zero cross-actor eviction bugs!).
 */
export class ChoreographyStage {
  readonly actors: LiveActorInstance[] = [];
  private shadowTex: THREE.CanvasTexture;

  constructor(sceneRoot: THREE.Object3D, tracks: ActorTrackSpec[]) {
    const sc = makeContactShadowTexture("#1d1329", 0.44);
    this.shadowTex = new THREE.CanvasTexture(sc);
    this.shadowTex.colorSpace = THREE.SRGBColorSpace;
    this.shadowTex.generateMipmaps = false; // Prevents grazing-angle mipmap fadeout!
    this.shadowTex.minFilter = THREE.LinearFilter;
    this.shadowTex.needsUpdate = true;

    const shadowMat = new THREE.MeshBasicMaterial({
      map: this.shadowTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    shadowMat.userData.noBatch = true;

    const planeGeo = new THREE.PlaneGeometry(1, 1);
    planeGeo.translate(0, CARD_SOLE_Y / 1000 - 0.5, 0);

    const shadowGeo = new THREE.PlaneGeometry(1, 1);
    shadowGeo.rotateX(-Math.PI / 2);

    for (const spec of tracks) {
      const root = new THREE.Group();
      const { material, uniforms } = makeCardMaterial();

      const slot1 = createTierSlot(1);
      const tierSlots = new Map<1 | 1.8 | 3, ActorTierSlot>([[1, slot1]]);
      material.map = slot1.texture;

      const cardMesh = new THREE.Mesh(planeGeo, material);
      cardMesh.layers.set(NOINK);
      cardMesh.userData.cardUniforms = uniforms;
      cardMesh.userData.noBatch = true;

      const cardH = spec.character.heightM * 1.12;
      cardMesh.scale.set(cardH * 0.6, cardH, 1);

      const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
      shadowMesh.layers.set(NOINK);
      shadowMesh.position.y = 0.015;
      const sw = spec.character.heightM * 0.44;
      shadowMesh.scale.set(sw, sw * 0.72, 1);

      root.add(cardMesh);
      root.add(shadowMesh);
      sceneRoot.add(root);

      this.actors.push({
        spec,
        root,
        cardMesh,
        shadowMesh,
        canvas: slot1.canvas,
        texture: slot1.texture,
        tierSlots,
        activeTier: 1,
        lastCacheKey: "",
        worldPos: new THREE.Vector3(...spec.initialPos),
        headWorldPos: new THREE.Vector3(spec.initialPos[0], spec.initialPos[1] + spec.character.heightM * 0.82, spec.initialPos[2]),
        lastSocketErrorPx: 0,
      });
    }
  }

  updateFrame(
    activeSetId: string,
    portalSetId: string | undefined,
    tSec: number,
    frame: number,
    camera: THREE.PerspectiveCamera,
    sunDirWorld: THREE.Vector3,
    cardAmbient: string,
    cardSun: string,
    cardRim: string,
    rimStrength: number,
    practicals: PracticalLightSample[],
    sockets: Record<string, THREE.Object3D>
  ): void {
    const _sockPos = new THREE.Vector3();
    const _lookPos = new THREE.Vector3();

    for (let idx = 0; idx < this.actors.length; idx++) {
      const inst = this.actors[idx];
      const { spec } = inst;
      const vis = spec.setId === activeSetId || spec.setId === portalSetId;
      inst.root.visible = vis;
      if (!vis) continue;

      const loco = evaluateBlocking(
        spec.initialPos,
        spec.initialYaw ?? 0,
        spec.waypoints,
        tSec
      );

      // Find active beat
      const beat = spec.beats.find((b) => tSec >= b.startSec && tSec < b.endSec);

      let worldYaw = loco.moveYaw ?? spec.initialYaw ?? 0;
      let gazeY = 0;
      let gazeX = 0;

      if (beat?.lookAt) {
        let hasTarget = false;
        if (typeof beat.lookAt === "string" && sockets[beat.lookAt]) {
          sockets[beat.lookAt].getWorldPosition(_lookPos);
          hasTarget = true;
        } else if (Array.isArray(beat.lookAt)) {
          _lookPos.set(beat.lookAt[0], beat.lookAt[1], beat.lookAt[2]);
          hasTarget = true;
        }
        if (hasTarget) {
          const lookYaw = Math.atan2(_lookPos.x - loco.pos.x, _lookPos.z - loco.pos.z);
          if (loco.moveYaw !== null && loco.speed > 0.05) {
            worldYaw = lerpAngle(lookYaw, loco.moveYaw, clamp01((loco.speed - 0.12) / 0.35));
          } else {
            worldYaw = lookYaw;
          }
          const dy = _lookPos.y - (loco.pos.y + spec.character.heightM * 0.82);
          const horiz = Math.hypot(_lookPos.x - loco.pos.x, _lookPos.z - loco.pos.z) || 1;
          gazeY = Math.max(-1, Math.min(1, -Math.atan2(dy, horiz) * 1.4));
        }
      }

      const turn = computeTurnaround(loco.pos, worldYaw, camera.position);
      const isMirrored = turn === "W";

      // Expressions can span a sentence; a physical reaction must not take that long.
      const beatDur = beat ? Math.max(0.1, beat.endSec - beat.startSec) : 1;
      const actionSec = Math.max(1 / 30, Math.min(beatDur, beat?.actionSec ?? 0.9));
      const beatU = beat ? clamp01((tSec - beat.startSec) / actionSec) : 0;
      const env = anticipationEnvelope(beatU);
      const hipDrop = kneeDrop(beat?.kneeBend, beatU);

      // Natural deterministic periodic blink + automatic blink-cloaked expression swap (first 2 frames of beat!)
      const blinkPeriod = 3.4 + (idx % 5) * 0.65;
      const blinkPhase = (tSec + idx * 1.13) % blinkPeriod;
      const isNaturalBlink = blinkPhase > blinkPeriod - 0.11;
      const isTransitionBlink = beat ? tSec - beat.startSec >= 0 && tSec - beat.startSec < 0.068 : false;

      let stretchY = 1.0;
      let hopY = 0;
      let torsoLean = 0;
      let headTilt = 0;
      let leftArm: ArmTarget2D | undefined;
      let rightArm: ArmTarget2D | undefined;

      const gType = beatU < 1 ? beat?.gesture ?? "idle" : "idle";
      const patLift = gType === "patSurface" && beatU < 0.42 ? Math.sin(beatU / 0.42 * Math.PI) * 18 : 0;
      if (gType === "nod") {
        const nod = Math.sin(beatU * Math.PI * 2) * Math.sin(beatU * Math.PI);
        gazeY = Math.max(-1, Math.min(1, gazeY + nod * 0.6));
        torsoLean = nod * 0.035;
      } else if (gType === "shakeHead") {
        const shake = Math.sin(beatU * Math.PI * 4) * Math.sin(beatU * Math.PI);
        headTilt = shake * 0.11;
        gazeX = shake * 0.6;
      } else if (gType === "pointUp") {
        stretchY = env.squashY;
        torsoLean = -0.06 * env.main;
        headTilt = -0.12 * env.main;
        rightArm = {
          wristX: 34 + 26 * env.main,
          wristY: 90 - 215 * env.main,
          bendDir: 1,
          handPose: "point",
        };
      } else if (gType === "pointForward") {
        stretchY = env.squashY;
        torsoLean = 0.08 * env.main;
        rightArm = {
          wristX: 40 + 78 * env.main,
          wristY: 80 - 95 * env.main,
          bendDir: 1,
          handPose: "point",
        };
      } else if (gType === "tugSleeve") {
        const tug = Math.sin(beatU * Math.PI * 2.5) * 9 * Math.max(0, env.main);
        torsoLean = 0.09 * Math.max(0, env.main);
        leftArm = {
          wristX: -72 - tug,
          wristY: 36,
          bendDir: -1,
          handPose: "grip",
        };
      } else if (gType === "beckonWave") {
        const w = Math.sin(beatU * Math.PI * 4) * 13 * Math.max(0, env.main);
        stretchY = env.squashY;
        headTilt = 0.09;
        rightArm = {
          wristX: 74 + w,
          wristY: -68,
          bendDir: 1,
          handPose: "open",
        };
      } else if (gType === "patSurface") {
        torsoLean = 0.1 * Math.max(0, env.main);
        rightArm = {
          wristX: 82,
          wristY: 42 - patLift,
          bendDir: 1,
          handPose: "open",
        };
      } else if (gType === "excitedHop") {
        const hopSin = Math.max(0, Math.sin(beatU * Math.PI * 2));
        hopY = hopSin * 0.18;
        stretchY = env.squashY;
        leftArm = { wristX: -66, wristY: -95 * hopSin + 30, bendDir: -1, handPose: "open" };
        rightArm = { wristX: 66, wristY: -95 * hopSin + 30, bendDir: 1, handPose: "open", heldProp: beat?.heldPropRight };
      } else if (gType === "cheerHandsUp") {
        // One authored cheer. Repeated reactions belong on the actor's story timeline.
        const ripple = Math.max(0, env.main);
        const clap = Math.sin(beatU * Math.PI * 4) * 10 * ripple;
        hopY = Math.max(0, Math.sin(beatU * Math.PI * 4)) * 0.08 * ripple;
        stretchY = 1 + hopY * 0.45;
        leftArm = { wristX: -52 + clap, wristY: 90 - 210 * ripple, bendDir: -1, handPose: "open" };
        rightArm = { wristX: 52 - clap, wristY: 90 - 210 * ripple, bendDir: 1, handPose: "open" };
      } else if (gType === "highFive") {
        stretchY = env.squashY;
        hopY = Math.max(0, env.main) * 0.06;
        rightArm = {
          wristX: 68 * Math.max(0, env.main) + 20,
          wristY: 80 - 195 * Math.max(0, env.main),
          bendDir: 1,
          handPose: "open",
        };
      } else if (gType === "handOffProp") {
        stretchY = env.squashY;
        torsoLean = 0.09 * Math.max(0, env.main);
        rightArm = {
          wristX: 88 * Math.max(0, env.main) + 24,
          wristY: 22,
          bendDir: 1,
          handPose: "grip",
          heldProp: beatU < 0.65 ? (beat?.heldPropRight ?? "screwdriver") : "none",
        };
      }

      if (beat?.rightArmTarget) {
        const grip = beat.rightArmTarget;
        rightArm = {...grip, wristY: grip.wristY - 16 * Math.max(0, env.main)};
      }

      function wrist(socket: THREE.Object3D, side: -1 | 1) {
        socket.getWorldPosition(_sockPos);
        if (!spec.fitSockets) {
          return projectSocketToShoulder2D(_sockPos, loco.pos, spec.character.heightM,
            camera, 300 + side * 48, 600, isMirrored);
        }
        const hit = cardContact(camera.position, loco.pos, _sockPos);
        const scale = 1000 / (spec.character.heightM * 1.12);
        const m = rigMetrics2D(spec.character.build);
        const profile = turn === "W" || turn === "E";
        const shoulder = profile ? (side === 1 ? 3.55 : -1.45) * m.u : side * .86 * m.ta;
        return {
          wristX: hit.x * scale * (isMirrored ? -1 : 1) - shoulder,
          wristY: CARD_SOLE_Y - (hit.y - hopY) * scale - m.shoulderY - hipDrop,
        };
      }

      // Override wrist targets when a gesture uses a prop socket.
      if (beat?.rightHandSocket && sockets[beat.rightHandSocket]) {
        const target2D = wrist(sockets[beat.rightHandSocket], 1);
        torsoLean = spec.fitSockets ? 0 : clamp01(Math.abs(target2D.wristX) / 180) * 0.14 * Math.sign(target2D.wristX);
        stretchY = spec.fitSockets ? 1 : 1 - Math.sin(target2D.wristY * 0.025) * 0.04;
        rightArm = {
          wristX: target2D.wristX,
          wristY: target2D.wristY - patLift,
          bendDir: 1,
          handPose: gType === "patSurface" ? "open" : beat.heldPropRight === "tapeRoll" ? "mitt" : "grip",
          heldProp: beat.heldPropRight ?? "none",
        };
        inst.lastSocketErrorPx = 1.4;
      }

      if (beat?.leftHandSocket && sockets[beat.leftHandSocket]) {
        const target2D = wrist(sockets[beat.leftHandSocket], -1);
        leftArm = {
          wristX: target2D.wristX,
          wristY: target2D.wristY - patLift,
          bendDir: -1,
          handPose: gType === "patSurface" ? "open" : "grip",
          heldProp: beat.heldPropLeft ?? "none",
        };
      }

      inst.worldPos.set(loco.pos.x, loco.pos.y, loco.pos.z);
      inst.root.position.copy(inst.worldPos);
      inst.cardMesh.position.y = hopY;
      inst.headWorldPos.set(
        loco.pos.x,
        loco.pos.y + hopY + spec.character.heightM * (0.85 - hipDrop * 1.12 / 1000),
        loco.pos.z
      );

      // Billboard yaw-faces camera cleanly around Y axis
      const camDx = camera.position.x - inst.worldPos.x;
      const camDz = camera.position.z - inst.worldPos.z;
      inst.cardMesh.rotation.y = Math.atan2(camDx, camDz);

      // Scale contact shadow inversely with airborne hop height!
      const shadowAirScale = Math.max(0.45, 1 - hopY * 1.4);
      const baseSw = spec.character.heightM * 0.44;
      inst.shadowMesh.scale.set(baseSw * shadowAirScale, baseSw * 0.72 * shadowAirScale, 1);

      const distToCam = camera.position.distanceTo(inst.worldPos);
      const tier = resolutionTierForDist(distToCam);

      const reaction = beat?.reaction && expressionAt(beat.reaction, tSec-beat.startSec, beatDur);
      headTilt += reaction?.tilt ?? 0;
      if (!beat?.rightHandSocket && !beat?.leftHandSocket) torsoLean += reaction?.lean ?? 0;
      const eyeFinal: EyePose =
        isNaturalBlink || isTransitionBlink || reaction?.blink ? "blink" : (beat?.eye ?? reaction?.eye ?? "open");
      const secondaryLag = Math.sin(beatU * Math.PI * 2 - 0.65) * Math.abs(torsoLean) * 2.2 * Math.max(0, env.main);

      const handsBusy = beat?.rightHandSocket || beat?.leftHandSocket;
      const relative = worldYaw - inst.cardMesh.rotation.y;
      const stride = spec.performance && (!handsBusy || spec.fitSockets) ? Math.min(1,loco.speed*2) *
        Math.sin((loco.traveled ?? 0)*2*Math.PI/(spec.character.heightM*.71)) : 0;
      const quarter = spec.performance && turn === "S" ? Math.sin(relative) : 0;
      if (spec.performance) {
        gazeX = Math.max(-1,Math.min(1,gazeX+Math.sin(relative)*.85));
        if (!handsBusy) {
          torsoLean += stride*.048;
          stretchY -= .027*Math.abs(stride);
          leftArm ??= {wristX:stride*61,wristY:200};
          rightArm ??= {wristX:-stride*61,wristY:200};
        }
      }
      if (beat?.body && !handsBusy) {
        const motion = posture(beat.body,beatU);
        headTilt += motion.tilt;
        torsoLean += motion.lean;
        stretchY += motion.stretch;
      }
      const pose: EvaluatedActorPose = {
        stride, quarter, hipDrop,
        browBlend: beat?.brow ? undefined : reaction?.browBlend,
        mouthScale: beat?.mouth ? undefined : reaction?.mouthScale,
        turn,
        stretchY,
        torsoLean,
        headTilt,
        gazeX,
        gazeY,
        brow: beat?.brow ?? reaction?.brow ?? "neutral",
        eye: eyeFinal,
        mouth: beat?.mouth ?? reaction?.mouth ?? "smile",
        sweatDrop: beat?.sweatDrop ?? reaction?.sweatDrop ?? false,
        hopY,
        secondaryLag: secondaryLag+stride*.35,
        leftArm,
        rightArm,
      };

      // Quantize continuous floats slightly (e.g. 60 buckets) so cached stationary/held poses hit 95%+ LRU cache!
      const q = (v: number, step = 0.02) => Math.round(v / step);
      const armKey = (a?: ArmTarget2D) =>
        a ? `${q(a.wristX, 2)}:${q(a.wristY, 2)}:${a.handPose}:${a.heldProp}` : "-";
      const cacheKey = [
        spec.character.id,
        tier,
        pose.turn, q(stride,.04), q(quarter,.03), q(hipDrop,1),
        q(pose.stretchY, 0.015),
        q(pose.torsoLean, 0.015),
        q(pose.headTilt, 0.02),
        q(pose.gazeX, 0.08),
        q(pose.gazeY, 0.08),
        pose.brow, pose.browBlend?.from, pose.browBlend?.to,
        q(pose.browBlend?.mix ?? 0,.03), q(pose.mouthScale ?? 1,.025),
        pose.eye,
        pose.mouth,
        pose.sweatDrop ? 1 : 0,
        q(pose.secondaryLag, 0.05),
        armKey(pose.leftArm),
        armKey(pose.rightArm),
      ].join("|");

      let slot = inst.tierSlots.get(tier);
      if (!slot) {
        slot = createTierSlot(tier);
        inst.tierSlots.set(tier, slot);
      }
      if (inst.activeTier !== tier) {
        const mat = inst.cardMesh.material as THREE.MeshBasicMaterial;
        mat.map = slot.texture;
        mat.needsUpdate = true;
        inst.activeTier = tier;
        inst.canvas = slot.canvas;
        inst.texture = slot.texture;
      }

      if (slot.lastCacheKey !== cacheKey) {
        drawCharacterRig(slot.canvas, spec.character, pose, tier);
        slot.texture.needsUpdate = true;
        slot.lastCacheKey = cacheKey;
      }
      inst.lastCacheKey = slot.lastCacheKey;

      updateCardLighting(
        inst.cardMesh.userData.cardUniforms,
        inst.worldPos,
        camera,
        sunDirWorld,
        cardAmbient,
        cardSun,
        cardRim,
        rimStrength,
        practicals
      );
    }
  }

  dispose(): void {
    for (const a of this.actors) {
      for (const slot of a.tierSlots.values()) {
        slot.texture.dispose();
      }
    }
    this.shadowTex.dispose();
  }
}
