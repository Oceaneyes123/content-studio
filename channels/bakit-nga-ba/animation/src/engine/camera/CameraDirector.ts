import {COVERAGE} from "./Cinematography";
import {direct, focusDepth, type Direction} from "./CameraPaths";
import * as THREE from "three";
import { LightPresetName } from "../lighting/presets";

export type ShotArchetype =
  | "establishingWide"
  | "mediumGroup"
  | "twoShot"
  | "overTheShoulder"
  | "mediumClose"
  | "reactionMCU"
  | "macroInsert"
  | "lowAngleHero"
  | "birdsEyeOverhead"
  | "portalFlyThrough";

export type TransitionIn =
  | "cut"
  | "whipPanLeft"
  | "whipPanRight"
  | "whipZoomIn"
  | "whipZoomOut"
  | "matchFollow";

export type HoldStyle = "authored" | "tripod" | "settled" | "handheld";

export interface CameraKey {
  sec: number;
  /** Transition glide duration from previous camera state into this key (0.45 - 1.1s for crisp swoops) */
  durSec?: number;
  camPos: [number, number, number];
  target: [number, number, number];
  fov?: number;
  roll?: number;
  focusDist?: number;
}

export interface ShotSpec {
  direction?: Direction;
  id: number;
  name: string;
  setId: string;
  /** Optional second set kept visible simultaneously during doorway/portal fly-throughs. */
  portalSetId?: string;
  startSec: number;
  endSec: number;
  archetype: ShotArchetype;
  transitionIn: TransitionIn;
  lightPreset: LightPresetName;
  lightPresetEnd?: LightPresetName;
  /** Narrative/editorial justification required by validate_plan.mjs */
  narrativePurpose:
    | "hook_mystery"
    | "setup"
    | "escalation"
    | "insert_proof"
    | "comic_pause"
    | "payoff_reveal"
    | "loop_bridge";
  visualNewInfo: string;

  /** Start & optional end look-at target in active set coordinates */
  target: [number, number, number];
  targetEnd?: [number, number, number];

  /** Explicit camera start/end OR relative spherical offsets */
  camPos?: [number, number, number];
  camPosEnd?: [number, number, number];

  /** Multi-keyframe intra-shot fast swoops (restores energetic ParolShort-style glides & punch-ins!) */
  keys?: CameraKey[];
  /** Continuous exponential dolly per second; legacy pushes use 0.045–0.105. Negative pulls back. */
  pushRate?: number;

  /** Spherical overrides if camPos not directly specified */
  dist?: number;
  distEnd?: number;
  yaw?: number;
  yawEnd?: number;
  pitch?: number;
  pitchEnd?: number;

  fov?: number;
  fovEnd?: number;

  /** Lens blur circle of confusion at infinity (0 = crisp deep focus, 14-24 = cinematic shallow DoF) */
  dofBlur?: number;
  /** Optional explicit focus distance start/end for motivated rack focus! */
  focusDist?: number;
  focusDistEnd?: number;

  holdStyle?: HoldStyle;
  /** Optional subtitle vertical band override (default 76%) to avoid covering lower-frame hero inserts */
  subtitleTopPercent?: number;
  /** Explicit QA override flags when intentional */
  allowStaticHold?: boolean;
}

export interface CameraKick {
  sec: number;
  amp: number; // in meters/radians micro-impulse (e.g. 0.08 - 0.18)
  decaySec?: number;
  reason: string; // must correspond to a physical event
}

export interface EvaluatedCameraFrame {
  shot: ShotSpec;
  shotProgress: number;
  pos: THREE.Vector3;
  target: THREE.Vector3;
  fov: number;
  roll: number;
  focusDist: number;
  dofBlur: number;
  whipBlurVec: [number, number];
  subtitleTopPercent: number;
}

const ARCHETYPE_DEFAULTS: Record<
  ShotArchetype,
  { dist: number; pitch: number; fov: number; dofBlur: number; hold: HoldStyle }
> = {
  establishingWide: { dist: 13.5, pitch: 0.12, fov: 34, dofBlur: 10, hold: "authored" },
  mediumGroup: { dist: 8.2, pitch: 0.06, fov: 36, dofBlur: 13, hold: "authored" },
  twoShot: { dist: 5.6, pitch: 0.05, fov: 38, dofBlur: 15, hold: "authored" },
  overTheShoulder: { dist: 4.2, pitch: 0.06, fov: 42, dofBlur: 19, hold: "authored" },
  mediumClose: { dist: 3.6, pitch: 0.04, fov: 40, dofBlur: 18, hold: "authored" },
  reactionMCU: { dist: 2.35, pitch: 0.02, fov: 46, dofBlur: 22, hold: "authored" },
  macroInsert: { dist: 1.55, pitch: 0.22, fov: 44, dofBlur: 22, hold: "authored" },
  lowAngleHero: { dist: 8.4, pitch: -0.14, fov: 32, dofBlur: 12, hold: "authored" },
  birdsEyeOverhead: { dist: 11.0, pitch: 1.38, fov: 35, dofBlur: 6, hold: "authored" },
  portalFlyThrough: { dist: 9.0, pitch: 0.05, fov: 36, dofBlur: 14, hold: "authored" },
};

function smooth01(x: number): number {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
}

function smoother01(x: number): number {
  const t = Math.max(0, Math.min(1, x));
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/** Deterministic handheld breath noise (zero random jitter across renders). */
function breathNoise(t: number, freq: number, seed: number): number {
  return (
    Math.sin(t * freq + seed) * 0.6 +
    Math.sin(t * freq * 1.73 + seed * 2.1) * 0.3 +
    Math.cos(t * freq * 2.41 + seed * 0.7) * 0.1
  );
}

export class CameraDirector {
  readonly shots: ShotSpec[];
  readonly kicks: CameraKick[];

  constructor(shots: ShotSpec[], kicks: CameraKick[] = []) {
    this.shots = [...shots].sort((a, b) => a.startSec - b.startSec);
    this.kicks = kicks;
  }

  findShot(tSec: number): { shot: ShotSpec; index: number } {
    for (let i = this.shots.length - 1; i >= 0; i--) {
      if (tSec >= this.shots[i].startSec) {
        return { shot: this.shots[i], index: i };
      }
    }
    return { shot: this.shots[0], index: 0 };
  }

  evaluate(tSec: number, fps = 30): EvaluatedCameraFrame {
    const { shot, index } = this.findShot(tSec);
    const dur = Math.max(0.033, shot.endSec - shot.startSec);
    const rawU = Math.max(0, Math.min(1, (tSec - shot.startSec) / dur));
    const u = smoother01(rawU);

    const def = ARCHETYPE_DEFAULTS[shot.archetype];
    let target: THREE.Vector3;
    let pos: THREE.Vector3;
    let fov: number;
    let roll = 0;
    let focusDist: number;

    const framePhase = THREE.MathUtils.clamp((tSec - shot.startSec) / Math.max(1 / fps, dur - 1 / fps), 0, 1);
    if (shot.direction) {
      ({pos, target, fov} = direct(shot, shot.direction, framePhase, def.fov, tSec));
      focusDist = pos.distanceTo(target);
    } else if (shot.keys && shot.keys.length > 0) {
      // Multi-keyframe energetic camera swoops matching ParolShort's dynamic feel!
      const k0 = shot.keys[0];
      pos = new THREE.Vector3(...k0.camPos);
      target = new THREE.Vector3(...k0.target);
      fov = k0.fov ?? shot.fov ?? def.fov;
      roll = k0.roll ?? 0;
      focusDist = k0.focusDist ?? pos.distanceTo(target);

      for (let i = 1; i < shot.keys.length; i++) {
        const k = shot.keys[i];
        if (tSec < k.sec) break;
        const gDur = Math.max(0.15, k.durSec ?? 0.75);
        const w = smoother01((tSec - k.sec) / gDur);
        const np = new THREE.Vector3(...k.camPos);
        const nt = new THREE.Vector3(...k.target);
        const nf = k.fov ?? fov;
        const nr = k.roll ?? 0;
        const nfd = k.focusDist ?? np.distanceTo(nt);

        pos.lerp(np, w);
        target.lerp(nt, w);
        fov = fov + (nf - fov) * w;
        roll = roll + (nr - roll) * w;
        focusDist = focusDist + (nfd - focusDist) * w;
      }

    } else {
      const t0 = shot.target;
      const t1 = shot.targetEnd ?? t0;
      target = new THREE.Vector3(
        t0[0] + (t1[0] - t0[0]) * u,
        t0[1] + (t1[1] - t0[1]) * u,
        t0[2] + (t1[2] - t0[2]) * u
      );

      if (shot.camPos) {
        const p0 = shot.camPos;
        const p1 = shot.camPosEnd ?? p0;
        pos = new THREE.Vector3(
          p0[0] + (p1[0] - p0[0]) * u,
          p0[1] + (p1[1] - p0[1]) * u,
          p0[2] + (p1[2] - p0[2]) * u
        );
      } else {
        const d0 = shot.dist ?? def.dist;
        const d1 = shot.distEnd ?? d0;
        const dist = d0 + (d1 - d0) * u;

        const y0 = shot.yaw ?? 0;
        const y1 = shot.yawEnd ?? y0;
        const yaw = y0 + (y1 - y0) * u;

        const pt0 = shot.pitch ?? def.pitch;
        const pt1 = shot.pitchEnd ?? pt0;
        const pitch = pt0 + (pt1 - pt0) * u;

        const cosP = Math.cos(pitch);
        pos = new THREE.Vector3(
          target.x + Math.sin(yaw) * cosP * dist,
          target.y + Math.sin(pitch) * dist,
          target.z + Math.cos(yaw) * cosP * dist
        );
      }

      const fov0 = shot.fov ?? def.fov;
      const fov1 = shot.fovEnd ?? fov0;
      fov = fov0 + (fov1 - fov0) * u;

      const autoFocus = pos.distanceTo(target);
      const f0 = shot.focusDist ?? autoFocus;
      const f1 = shot.focusDistEnd ?? (shot.focusDist !== undefined ? shot.focusDist : autoFocus);
      focusDist = f0 + (f1 - f0) * u;
    }

    // Dolly continues between short reframes, including shots without camera keys.
    if (shot.pushRate) {
      const pushScale = Math.exp(-shot.pushRate * Math.max(0, tSec - shot.startSec));
      pos.sub(target).multiplyScalar(pushScale).add(target);
    }

    const hold = shot.holdStyle ?? def.hold;
    const wobbleAmp = hold === "settled" ? 0.015 : hold === "handheld" ? 0.048 : 0;
    if (wobbleAmp > 0) {
      pos.x += breathNoise(tSec, 1.45, shot.id * 3.7) * wobbleAmp;
      pos.y += breathNoise(tSec, 1.12, shot.id * 7.1) * wobbleAmp * 0.75;
    }
    if (hold === "handheld") {
      roll += breathNoise(tSec, 0.9, shot.id) * 0.012;
    }

    // Whip-pan / whip-zoom transition kinematics (first 4 frames of incoming shot + last 3 frames of outgoing shot)
    const whipDur = 4 / fps;
    let whipX = 0;
    let whipY = 0;

    const intoShot = tSec - shot.startSec;
    if (intoShot >= 0 && intoShot < whipDur && shot.transitionIn !== "cut" && shot.transitionIn !== "matchFollow") {
      const w = 1 - smooth01(intoShot / whipDur);
      if (shot.transitionIn === "whipPanRight") {
        pos.x -= w * 2.4;
        target.x -= w * 1.9;
        whipX = w * 0.09;
      } else if (shot.transitionIn === "whipPanLeft") {
        pos.x += w * 2.4;
        target.x += w * 1.9;
        whipX = -w * 0.09;
      } else if (shot.transitionIn === "whipZoomIn") {
        fov += w * 16;
        whipY = w * 0.07;
      } else if (shot.transitionIn === "whipZoomOut") {
        fov -= w * 14;
        whipY = -w * 0.07;
      }
    }

    const nextShot = this.shots[index + 1];
    const outWhipDur = 3 / fps;
    if (
      nextShot &&
      tSec > shot.endSec - outWhipDur &&
      nextShot.transitionIn !== "cut" &&
      nextShot.transitionIn !== "matchFollow"
    ) {
      const w = smooth01((tSec - (shot.endSec - outWhipDur)) / outWhipDur);
      if (nextShot.transitionIn === "whipPanRight") {
        pos.x += w * 1.9;
        target.x += w * 1.5;
        whipX = w * 0.09;
      } else if (nextShot.transitionIn === "whipPanLeft") {
        pos.x -= w * 1.9;
        target.x -= w * 1.5;
        whipX = -w * 0.09;
      } else if (nextShot.transitionIn === "whipZoomIn") {
        fov -= w * 12;
        whipY = w * 0.07;
      } else if (nextShot.transitionIn === "whipZoomOut") {
        fov += w * 12;
        whipY = -w * 0.07;
      }
    }

    // Event-gated physical impact kicks
    for (const k of this.kicks) {
      const dt = tSec - k.sec;
      const dec = k.decaySec ?? 0.24;
      if (dt >= 0 && dt < dec) {
        const env = Math.exp((-dt * 5.0) / dec) * Math.cos(dt * 42);
        pos.y += env * k.amp * 0.35;
        roll += env * k.amp * 0.08;
      }
    }

    const explicitFocus = shot.focusDist !== undefined || shot.focusDistEnd !== undefined ||
      shot.keys?.some(k => k.focusDist !== undefined);
    if (!explicitFocus) focusDist = pos.distanceTo(target);
    if (shot.direction?.focus) focusDist = focusDepth(shot.direction.focus, framePhase, pos, target);

    return {
      shot,
      shotProgress: rawU,
      pos,
      target,
      fov,
      roll,
      focusDist: Math.max(0.6, focusDist),
      dofBlur: shot.dofBlur ?? (shot.direction?.coverage ? COVERAGE[shot.direction.coverage].blur : def.dofBlur),
      whipBlurVec: [whipX, whipY],
      subtitleTopPercent: shot.subtitleTopPercent ?? 76,
    };
  }
}
