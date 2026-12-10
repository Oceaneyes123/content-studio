import {
  CharacterIdentity,
  BodySilhouette,
  HairStyle,
  HatStyle,
  OutfitTop,
} from "../character/turnaround";
import { ActorTrackSpec, ActionBeat } from "./timeline";

export interface CrowdSpawnOptions {
  setId: string;
  count: number;
  /** Center of spectator arc */
  arcCenter: [number, number, number];
  radiusX: number;
  radiusZ: number;
  /** Angle span in radians (e.g. [-0.9, 0.9] on camera side of spectacle) */
  angleRange: [number, number];
  /** 3D focal point or socket all spectators orient toward (supports rear-facing staging) */
  focalTarget: [number, number, number] | string;
  /** Optional synchronized cheer window */
  cheerWindow?: [number, number];
  totalDurationSec: number;
}

const SKIN_TONES = ["#e3a87d", "#d69467", "#c98456", "#ebba94", "#be784b"];
const TOP_COLORS = ["#d94e4e", "#3b82c4", "#e08d3c", "#4ea36a", "#7b5ea7", "#d46a84", "#e6b84c"];
const HAIR_STYLES: HairStyle[] = ["shortCap", "pompadour", "spiky", "braids", "grandmaBun", "sidePart"];
const TOP_STYLES: OutfitTop[] = ["plain", "buttoned", "striped", "vest", "barong"];
const BUILDS: BodySilhouette[] = ["average", "lean", "broad", "child", "average"];
const HATS: HatStyle[] = ["none", "none", "baseballCap", "salakot", "none", "fedora"];

/**
 * Generates a visually diverse, non-robotic crowd of spectators who:
 *  1. Have varied heights, silhouettes, hairstyles, and palettes
 *  2. Actually face the focal spectacle (`lookAt: focalTarget`), naturally presenting
 *     rear silhouettes when the camera is behind the crowd.
 *  3. React with staggered timing during `cheerWindow`.
 */
export function makeSpectatorCrowd(opts: CrowdSpawnOptions): ActorTrackSpec[] {
  const tracks: ActorTrackSpec[] = [];
  const [a0, a1] = opts.angleRange;

  for (let i = 0; i < opts.count; i++) {
    const u = opts.count === 1 ? 0.5 : i / (opts.count - 1);
    const jitter = ((i * 73) % 19) / 19 - 0.5;
    const ang = a0 + (a1 - a0) * u + jitter * 0.08;
    const rJit = 1 + (((i * 37) % 13) / 13 - 0.5) * 0.16;

    const x = opts.arcCenter[0] + Math.sin(ang) * opts.radiusX * rJit;
    const z = opts.arcCenter[2] + Math.cos(ang) * opts.radiusZ * rJit;
    const y = opts.arcCenter[1];

    const build = BUILDS[i % BUILDS.length];
    const heightM =
      build === "child" ? 1.24 : build === "lean" ? 1.74 : build === "broad" ? 1.72 : 1.66 + jitter * 0.06;

    const character: CharacterIdentity = {
      id: `crowd_${opts.setId}_${i}`,
      build,
      heightM,
      skin: SKIN_TONES[i % SKIN_TONES.length],
      hair: HAIR_STYLES[i % HAIR_STYLES.length],
      hairColor: i % 5 === 4 ? "#595259" : "#221a1f",
      hat: HATS[i % HATS.length],
      hatColor: TOP_COLORS[(i + 2) % TOP_COLORS.length],
      top: TOP_STYLES[i % TOP_STYLES.length],
      topColor: TOP_COLORS[i % TOP_COLORS.length],
      accentColor: "#ffd166",
    };

    const beats: ActionBeat[] = [];
    if (opts.cheerWindow) {
      const [c0, c1] = opts.cheerWindow;
      if (c0 > 0) {
        beats.push({
          startSec: 0,
          endSec: c0,
          gesture: "idle",
          lookAt: opts.focalTarget,
          mouth: "smile",
        });
      }
      // ponytail: shared cheer window; author individual ActorTrackSpec beats for distinct story roles.
      let cursor = c0;
      const cadence = 1.25 + (i % 3) * 0.13;
      for (let start = c0 + (i % 5) * 0.12; start < c1; start += cadence) {
        if (start > cursor) beats.push({
          startSec: cursor, endSec: start, gesture: "idle", lookAt: opts.focalTarget, mouth: "smile",
        });
        const end = Math.min(start + 0.9, c1);
        beats.push({
          startSec: start, endSec: end, gesture: "cheerHandsUp", lookAt: opts.focalTarget,
          eye: "happyArc", mouth: "openLaugh",
        });
        cursor = end;
      }
      if (cursor < c1) beats.push({
        startSec: cursor, endSec: c1, gesture: "idle", lookAt: opts.focalTarget, mouth: "smile",
      });
      if (c1 < opts.totalDurationSec) {
        beats.push({
          startSec: c1,
          endSec: opts.totalDurationSec + 1,
          gesture: "idle",
          lookAt: opts.focalTarget,
          mouth: "smile",
        });
      }
    } else {
      beats.push({
        startSec: 0,
        endSec: opts.totalDurationSec + 1,
        gesture: "idle",
        lookAt: opts.focalTarget,
        mouth: "smile",
      });
    }

    tracks.push({
      character,
      setId: opts.setId,
      initialPos: [x, y, z],
      initialYaw: Math.PI, // Facing -Z toward spectacle by default
      beats,
    });
  }

  return tracks;
}
