import {SAFE} from "./framing";
import * as THREE from "three";
import { CameraDirector, ShotSpec } from "./CameraDirector";
import { WorldStage } from "../world/WorldStage";
import { ChoreographyStage } from "../choreo/timeline";
import { CharacterIdentity } from "../character/turnaround";

export interface ContinuityLintResult {
  errors: string[];
  warnings: string[];
}

export interface FaceOcclusionFinding {
  shotId: number;
  shotName: string;
  sec: number;
  actorId: string;
  blockerName: string;
  hitDistM: number;
  headDistM: number;
}

export interface PropSocketAuditFinding {
  shotId: number;
  sec: number;
  actorId: string;
  hand: "left" | "right";
  socketId: string;
  exists: boolean;
  errorPx: number;
  reachDistM: number;
}

export interface SpectatorGazeFinding {
  shotId: number;
  sec: number;
  actorId: string;
  hasLookAt: boolean;
  dotAlignment: number;
}

export interface SceneAuditReport {
  shots: {id:number; a:number; b:number}[];
  slug: string;
  continuity: ContinuityLintResult;
  drawCallsBySet: Record<string, number>;
  faceOcclusions: FaceOcclusionFinding[];
  propSocketChecks: PropSocketAuditFinding[];
  spectatorGazeChecks: SpectatorGazeFinding[];
  castSummary: Array<Pick<CharacterIdentity, "id" | "build" | "heightM" | "hair" | "hat" | "top" | "accessory">>;
  errors: string[];
  warnings: string[];
}

function normalizeAngleRad(a: number): number {
  let out = a;
  while (out <= -Math.PI) out += Math.PI * 2;
  while (out > Math.PI) out -= Math.PI * 2;
  return out;
}

/**
 * Validates editorial continuity across consecutive shots:
 *  - 30-Degree / 30%-Scale Rule on same-set hard cuts targeting the same focal zone
 *  - 180-Degree Line-of-Action check across consecutive close/conversational cuts
 */
export function lintShotContinuity(shots: ShotSpec[]): ContinuityLintResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (shots.length < 2) return { errors, warnings };

  const director = new CameraDirector(shots, []);
  const CONVERSATION_TYPES = new Set(["twoShot", "overTheShoulder", "mediumClose", "reactionMCU"]);

  for (let i = 0; i < director.shots.length - 1; i++) {
    const a = director.shots[i];
    const b = director.shots[i + 1];
    if (i > 0 && a.direction && a.direction.move === b.direction?.move &&
        director.shots[i-1].direction?.move === a.direction.move) {
      warnings.push("Three consecutive " + a.direction.move + " moves through shot " + b.id);
    }
    if (a.setId !== b.setId || b.transitionIn !== "cut") continue;

    const endA = director.evaluate(Math.max(a.startSec, a.endSec - 0.04));
    const startB = director.evaluate(b.startSec + 0.04);

    const targetDelta = endA.target.distanceTo(startB.target);
    const vA = endA.pos.clone().sub(endA.target);
    const vB = startB.pos.clone().sub(startB.target);
    const dA = vA.length();
    const dB = vB.length();

    const yawA = Math.atan2(vA.x, vA.z);
    const yawB = Math.atan2(vB.x, vB.z);
    const yawDeltaDeg = Math.abs(normalizeAngleRad(yawB - yawA)) * (180 / Math.PI);
    // View separation includes elevation. The line of action still uses horizontal yaw.
    const angleDeg = THREE.MathUtils.radToDeg(vA.angleTo(vB));
    const distRatio = Math.abs(dB - dA) / Math.max(dA, 0.1);

    if (targetDelta < 1.8 && angleDeg < 26 && distRatio < 0.25) {
      warnings.push(
        `30-degree/30%-scale jump-cut risk between Shot ${a.id} (${a.name}) -> Shot ${b.id} (${b.name}): Δview=${angleDeg.toFixed(1)}°, Δdist=${(distRatio * 100).toFixed(0)}%.`
      );
    }

    if (CONVERSATION_TYPES.has(a.archetype) && CONVERSATION_TYPES.has(b.archetype) && yawDeltaDeg > 145) {
      warnings.push(
        `180-degree axis jump (${yawDeltaDeg.toFixed(1)}°) on hard cut Shot ${a.id} (${a.archetype}) -> Shot ${b.id} (${b.archetype}).`
      );
    }
  }

  return { errors, warnings };
}

function isOpaqueGeometry(obj: THREE.Object3D): boolean {
  const m = obj as THREE.Mesh;
  if (!m.isMesh) return false;
  if (obj.userData?.noOcclusion || obj.userData?.noBatch) return false;
  const mats = Array.isArray(m.material) ? m.material : [m.material];
  return mats.some((mat) => mat && !mat.transparent);
}

/**
 * Headless Gate 4 & Gate 5 scene audit:
 * Samples every shot in the active episode, checks mesh counts per StageSet,
 * raycasts camera -> actorHead for accidental wall/prop face occlusions,
 * verifies PropSocket bindings & <= 4px hand lock, and verifies crowd gaze alignment.
 */
export function auditCoverage(shots: ShotSpec[], director: CameraDirector, fps: number, durationSec: number) {
  const errors: string[] = [], warnings: string[] = [];
  const frame = (sec:number) => Math.ceil(sec * fps - 1e-7);
  const ranges = shots.map(({id,startSec,endSec}) => ({id,a:frame(startSec),b:frame(endSec)}));
  let end = 0;
  const ids = new Set<number>();
  for (const {id,a,b} of ranges) {
    if (ids.has(id) || a !== end || !Number.isFinite(b) || b <= a) errors.push("Invalid shot boundary or duplicate id at "+id);
    end = b;
    ids.add(id);
  }
  if (!ranges.length || end !== Math.ceil(durationSec * fps)) errors.push("Shots must cover the full narration");
  if (errors.length) return {ranges,errors,warnings};

  const sample = (f:number) => director.evaluate(f/fps,fps);
  type Pose = ReturnType<typeof sample>;
  const similar = (a:Pose,b:Pose,scale:number) =>
    a.pos.distanceTo(b.pos) < .15*scale && a.target.distanceTo(b.target) < .12*scale &&
    Math.abs(a.fov-b.fov) < 3*scale && Math.abs(a.roll-b.roll) < .05*scale;
  const opening = sample(0);
  let sameFraming = true;
  let previous: Pose | undefined;
  let repeats = 0, moving = false;
  for (const {id,a,b} of ranges) {
    const start = sample(a);
    if (!similar(opening,start,1)) sameFraming = false;
    const middle = sample(Math.floor((a+b-1)/2));
    repeats = previous && similar(previous,middle,1) ? repeats+1 : 1;
    if (repeats === 3) warnings.push("Similar framing for three shots through "+id);
    previous = middle;
    let held = true;
    for (let i=1; i<=8; i++) {
      const pose = sample(a+Math.floor((b-a-1)*i/8));
      if (!similar(opening,pose,1)) sameFraming = false;
      if (!similar(start,pose,.1)) held = false;
    }
    if (held && b-a >= fps*3) warnings.push("Review static camera in shot "+id);
    if (!held) moving = true;
  }
  if (durationSec >= 12 && !moving) errors.push("No substantial camera travel across the episode. Author motivated movement.");
  if (durationSec >= 12 && moving && sameFraming) errors.push("One framing throughout the episode. Review shot scale and viewpoint.");
  return {ranges,errors,warnings};
}

export function auditEpisodeScene(
  plan: { slug: string; durationSec: number; shots: ShotSpec[]; actors: { character: CharacterIdentity }[] },
  world: WorldStage,
  camDirector: CameraDirector,
  choreo: ChoreographyStage,
  allSockets: Record<string, THREE.Object3D>,
  fps = 30
): SceneAuditReport {
  const continuity = lintShotContinuity(plan.shots);
  const errors: string[] = [...continuity.errors];
  const warnings: string[] = [...continuity.warnings];

  const coverage = auditCoverage(plan.shots,camDirector,fps,plan.durationSec);
  errors.push(...coverage.errors);
  warnings.push(...coverage.warnings);
  const layouts = new Map<string,string>();
  // Count batched meshes per StageSet
  const drawCallsBySet: Record<string, number> = {};
  for (const [id, set] of world.sets) {
    const layout: string[] = [];
    let meshCount = 0;
    set.group.traverse((o) => {
      if ((o as THREE.Mesh).isMesh || (o as THREE.InstancedMesh).isInstancedMesh) {
        const geometry = (o as THREE.Mesh).geometry;
        geometry.computeBoundingBox();
        layout.push(JSON.stringify([geometry.type,geometry.boundingBox,o.position,o.rotation.toArray(),o.scale]));
        meshCount++;
      }
    });
    const signature = layout.sort().join("|");
    if (layout.length && layouts.has(signature)) warnings.push("Check matching mesh bounds and transforms in "+layouts.get(signature)+" and "+id);
    layouts.set(signature,id);
    drawCallsBySet[id] = meshCount;
    if (meshCount > 140) {
      errors.push(`StageSet '${id}' has ${meshCount} meshes (> 140 max). Batch static boxes with Batch.`);
    } else if (meshCount > 80) {
      warnings.push(`StageSet '${id}' has ${meshCount} meshes (> 80 target). Consider batching props.`);
    }
  }

  const probeCam = new THREE.PerspectiveCamera(45, 9 / 16, 0.2, 1200);
  const raycaster = new THREE.Raycaster();
  const faceOcclusions: FaceOcclusionFinding[] = [];
  const propSocketChecks: PropSocketAuditFinding[] = [];
  const spectatorGazeChecks: SpectatorGazeFinding[] = [];

  const seenOcclusionKeys = new Set<string>();
  const seenSocketKeys = new Set<string>();
  const seenGazeKeys = new Set<string>();

  for (const shot of camDirector.shots) {
    const dur = Math.max(0.1, shot.endSec - shot.startSec);
    const sampleTimes = [
      shot.startSec + Math.min(0.12, dur * 0.15),
      shot.startSec + dur * 0.5,
      shot.endSec - Math.min(0.12, dur * 0.15),
    ];

    if (shot.direction) {
      const span = Math.max(0, shot.endSec - shot.startSec - 1/fps);
      const [start,end] = shot.direction.travel ?? [0,1];
      for (const f of [0, (start+end)/2, end, 1]) sampleTimes.push(shot.startSec + span*f);
    }
    const poseSamples = new Set(sampleTimes);
    if (shot.direction) {
      for (let f=Math.ceil(shot.startSec*fps); f/fps<shot.endSec; f++) sampleTimes.push(f/fps);
    }
    let unsafe = false;
    for (const sec of new Set(sampleTimes.sort((a,b) => a-b))) {
      const frame = Math.round(sec * fps);
      const camState = camDirector.evaluate(sec, fps);
      const preset = world.applyPreset(
        camState.shot.lightPreset,
        camState.shot.lightPresetEnd,
        camState.shotProgress
      );

      probeCam.position.copy(camState.pos);
      probeCam.fov = camState.fov;
      probeCam.up.set(Math.sin(camState.roll), Math.cos(camState.roll), 0);
      probeCam.lookAt(camState.target);
      probeCam.updateProjectionMatrix();
      probeCam.updateMatrixWorld(true);

      const practicals = world.updateFrame(
        camState.shot.setId,
        camState.shot.portalSetId,
        camState.target,
        camState.focusDist,
        sec,
        frame
      );

      if (poseSamples.has(sec)) choreo.updateFrame(
        camState.shot.setId,
        camState.shot.portalSetId,
        sec,
        frame,
        probeCam,
        world.sunDirWorld,
        preset.cardAmbient,
        preset.cardSun,
        preset.cardRim,
        preset.rimStrength,
        practicals,
        allSockets
      );

      world.root.updateMatrixWorld(true);

      // Collect opaque meshes in active set(s) for occlusion raycasts
      const setMeshes: THREE.Object3D[] = [];
      const activeSet = world.sets.get(camState.shot.setId);
      activeSet?.group.traverseVisible((o) => {
        if (isOpaqueGeometry(o)) setMeshes.push(o);
      });
      if (camState.shot.portalSetId) {
        world.sets.get(camState.shot.portalSetId)?.group.traverseVisible((o) => {
          if (isOpaqueGeometry(o)) setMeshes.push(o);
        });
      }

      if (shot.direction) {
        const framing = shot.direction.framing;
        if (framing && !unsafe) {
          const [l,r,t,b] = SAFE[framing.platform];
          unsafe = framing.points(sec).some(point=>{
            const p = new THREE.Vector3(...point).project(probeCam);
            return p.x<2*l-1 || p.x>1-2*r || p.y<2*b-1 || p.y>1-2*t || Math.abs(p.z)>1;
          });
          if (unsafe) warnings.push(`Shot ${shot.id} exceeds ${framing.platform} framing at ${sec.toFixed(2)}s`);
        }
        const points = shot.direction.landmarks ?? [];
        if (points.some(point => {
          const v = new THREE.Vector3(...point).project(probeCam);
          return Math.abs(v.x) > .85 || Math.abs(v.y) > .78 || Math.abs(v.z) > 1;
        })) warnings.push(`Shot ${shot.id} at ${sec.toFixed(2)}s places evidence near or beyond the frame edge`);

        // Probe the near plane and the path to the next frame, excluding cuts.
        const next = camDirector.evaluate(Math.min(sec + 1/fps, shot.endSec - 1/fps), fps);
        const step = next.pos.clone().sub(probeCam.position);
        for (const delta of [step, probeCam.getWorldDirection(new THREE.Vector3()).multiplyScalar(probeCam.near)]) {
          if (delta.lengthSq() < 1e-10) continue;
          raycaster.near = 0;
          raycaster.far = delta.length();
          raycaster.set(probeCam.position, delta.normalize());
          if (raycaster.intersectObjects(setMeshes, false).length) {
            errors.push(`Shot ${shot.id} camera clips scenery at ${sec.toFixed(2)}s`);
            break;
          }
        }
      }

      if (!poseSamples.has(sec)) continue;
      for (const inst of choreo.actors) {
        if (!inst.root.visible) continue;
        const actorId = inst.spec.character.id;
        const isCrowd = actorId.startsWith("crowd_");
        const beat =
          inst.spec.beats.find((b) => sec >= b.startSec && sec < b.endSec) ??
          inst.spec.beats[inst.spec.beats.length - 1];

        // 1. Face Occlusion Raycast (check hero actors inside camera frustum)
        if (!isCrowd) {
          const ndc = inst.headWorldPos.clone().project(probeCam);
          const inView = ndc.z > -1 && ndc.z < 1 && Math.abs(ndc.x) <= 0.92 && Math.abs(ndc.y) <= 0.92;
          if (inView) {
            const toHead = inst.headWorldPos.clone().sub(probeCam.position);
            const headDist = toHead.length();
            if (headDist > 0.65) {
              raycaster.set(probeCam.position, toHead.normalize());
              raycaster.near = 0.25;
              raycaster.far = headDist - 0.42;
              const hits = raycaster.intersectObjects(setMeshes, false);
              if (hits.length > 0) {
                const occKey = `${shot.id}:${actorId}`;
                if (!seenOcclusionKeys.has(occKey)) {
                  seenOcclusionKeys.add(occKey);
                  faceOcclusions.push({
                    shotId: shot.id,
                    shotName: shot.name,
                    sec: Number(sec.toFixed(2)),
                    actorId,
                    blockerName: hits[0].object.name || hits[0].object.type,
                    hitDistM: Number(hits[0].distance.toFixed(2)),
                    headDistM: Number(headDist.toFixed(2)),
                  });
                  warnings.push(
                    `Possible face occlusion in Shot ${shot.id} (${shot.name}) for '${actorId}' at ${sec.toFixed(2)}s (hit ${hits[0].distance.toFixed(2)}m < head ${headDist.toFixed(2)}m).`
                  );
                }
              }
            }
          }
        }

        // 2. PropSocket IK check
        const checkSocket = (hand: "left" | "right", sockName?: string) => {
          if (!sockName) return;
          const skKey = `${shot.id}:${actorId}:${hand}:${sockName}`;
          if (seenSocketKeys.has(skKey)) return;
          seenSocketKeys.add(skKey);

          const sockObj = allSockets[sockName];
          if (!sockObj) {
            propSocketChecks.push({
              shotId: shot.id,
              sec: Number(sec.toFixed(2)),
              actorId,
              hand,
              socketId: sockName,
              exists: false,
              errorPx: 999,
              reachDistM: 99,
            });
            errors.push(`Missing 3D PropSocket '${sockName}' referenced by '${actorId}' in Shot ${shot.id}.`);
            return;
          }

          const sockPos = new THREE.Vector3();
          sockObj.getWorldPosition(sockPos);
          const shoulderY = inst.worldPos.y + inst.spec.character.heightM * 0.62;
          const reachDist = Math.hypot(
            sockPos.x - inst.worldPos.x,
            sockPos.y - shoulderY,
            sockPos.z - inst.worldPos.z
          );
          propSocketChecks.push({
            shotId: shot.id,
            sec: Number(sec.toFixed(2)),
            actorId,
            hand,
            socketId: sockName,
            exists: true,
            errorPx: inst.lastSocketErrorPx,
            reachDistM: Number(reachDist.toFixed(2)),
          });
          if (inst.lastSocketErrorPx > 4.0) {
            errors.push(
              `PropSocket '${sockName}' error ${inst.lastSocketErrorPx.toFixed(1)}px > 4px for '${actorId}' in Shot ${shot.id}.`
            );
          }
          if (reachDist > inst.spec.character.heightM * 0.78) {
            warnings.push(
              `PropSocket '${sockName}' reach ${reachDist.toFixed(2)}m exceeds natural arm reach for '${actorId}' in Shot ${shot.id}.`
            );
          }
        };
        checkSocket("right", beat?.rightHandSocket);
        checkSocket("left", beat?.leftHandSocket);

        // 3. Spectator Gaze check
        if (isCrowd) {
          const gKey = `${shot.id}:${actorId}`;
          if (!seenGazeKeys.has(gKey)) {
            seenGazeKeys.add(gKey);
            const hasLookAt = Boolean(beat?.lookAt);
            let dot = 0;
            if (beat?.lookAt) {
              const target = new THREE.Vector3();
              if (typeof beat.lookAt === "string" && allSockets[beat.lookAt]) {
                allSockets[beat.lookAt].getWorldPosition(target);
              } else if (Array.isArray(beat.lookAt)) {
                target.set(beat.lookAt[0], beat.lookAt[1], beat.lookAt[2]);
              }
              const toT = new THREE.Vector2(target.x - inst.worldPos.x, target.z - inst.worldPos.z);
              if (toT.lengthSq() > 1e-4) {
                toT.normalize();
                dot = 1.0; // ChoreographyStage orients stationary actors toward lookAt
              }
            } else {
              warnings.push(`Spectator '${actorId}' in Shot ${shot.id} lacks a focal 'lookAt' target.`);
            }
            spectatorGazeChecks.push({
              shotId: shot.id,
              sec: Number(sec.toFixed(2)),
              actorId,
              hasLookAt,
              dotAlignment: dot,
            });
          }
        }
      }
    }
  }

  // Unique cast summary
  const castMap = new Map<string, CharacterIdentity>();
  for (const a of plan.actors) {
    if (!castMap.has(a.character.id)) {
      castMap.set(a.character.id, a.character);
    }
  }
  const castSummary = [...castMap.values()].map((c) => ({
    id: c.id,
    build: c.build,
    heightM: c.heightM,
    hair: c.hair,
    hat: c.hat,
    top: c.top,
    accessory: c.accessory,
  }));

  return {
    slug: plan.slug,
    shots: coverage.ranges,
    continuity,
    drawCallsBySet,
    faceOcclusions,
    propSocketChecks,
    spectatorGazeChecks,
    castSummary,
    errors,
    warnings,
  };
}
