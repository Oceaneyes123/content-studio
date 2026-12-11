import timing from "../../../../../../productions/bakit-nga-ba/45-brown-na-bote-ng-beer/jesse-question-tone/timing.json";
import type { ActionBeat, EpisodePlanData, ShotSpec } from "../../engine";

export const FPS = 30;
export const FRAMES = Math.ceil(timing.duration_seconds * FPS);
export const durationSec = FRAMES / FPS;
type Vec = [number, number, number];
type SetId = "shop" | "brewery" | "lab" | "road";

const snap = (s: number) => Math.round(s * FPS) / FPS;
const cueSeconds = {
  hidden: 5.57, objection: 8.2, clear: 10.17, question: 14.53,
  theory: 18.67, history: 20.97, vintage: 25.27, brewing: 26.53,
  glass: 30.15, sunlight: 33.97, odor: 36.23, bitter: 37.13,
  uv: 40.33, hops: 43.20, strike: 47.32, reaction: 51.30,
  result: 52.67, smell: 54.68, skunk: 57.13, recoil: 58.36,
  amber: 60.97, sunglasses: 63.02, block: 64.58, comparison: 66.55,
  delivery: 68.87, noon: 70.58, store: 71.88, fresh: 73.40, loop: 75.72,
} as const;
// Use the same frame boundary for the shot cut, prop state, and actor beat.
export const cue = Object.fromEntries(
  Object.entries(cueSeconds).map(([key, sec]) => [key, snap(sec)]),
) as Record<keyof typeof cueSeconds, number>;

const hookCamera: Vec = [0.23, 1.74, 3.46];
const hookTarget: Vec = [0, 1.53, 0.19];
type Setup = {
  at: number; set: SetId; name: string; camera: Vec; target: Vec;
  lens: number; kind: ShotSpec["archetype"]; drift: number;
  transition?: ShotSpec["transitionIn"]; purpose?: ShotSpec["narrativePurpose"];
  push?: number; endTarget?: Vec;
};

const setups: Setup[] = [
  { at: 0, set: "shop", name: "Two amber bottles land on a corner-store counter", camera: hookCamera, target: hookTarget, lens: 45, kind: "twoShot", drift: -0.27, purpose: "hook_mystery" },
  { at: cue.hidden, set: "shop", name: "A friend lifts the bottle and tries to spot the fill line through the amber glass", camera: [-1.66, 1.71, 1.83], target: [-0.51, 1.50, 0.03], lens: 52, kind: "reactionMCU", drift: 0.17 },
  { at: cue.objection, set: "shop", name: "The keeper shakes her head and indicates the bottle", camera: [1.25, 1.72, 2.37], target: [0.54, 1.40, -0.16], lens: 42, kind: "reactionMCU", drift: -0.20 },
  { at: cue.clear, set: "lab", name: "A clear bottle admits a streak of light and the liquid reacts", camera: [0.30, 1.48, 2.72], target: [0.04, 1.32, 0], lens: 40, kind: "macroInsert", drift: -0.23, transition: "whipZoomIn" },
  { at: cue.question, set: "shop", name: "Low angle reveals the amber shoulders and both brand marks", camera: [-0.23, 1.31, 3.27], target: [0, 1.42, 0.22], lens: 44, kind: "lowAngleHero", drift: 0.31, push: 0.022, purpose: "setup" },
  { at: cue.theory, set: "shop", name: "The friend guesses that the old label explains the brown glass", camera: [-1.53, 1.96, 1.23], target: [-0.53, 1.69, -0.13], lens: 54, kind: "mediumClose", drift: 0.19 },
  { at: cue.history, set: "brewery", name: "An old brewery bench comes into view behind a wooden case", camera: [0.95, 2.10, 4.10], target: [0, 1.34, 0.0], lens: 49, kind: "establishingWide", drift: -0.36, transition: "whipPanRight" },
  { at: cue.vintage, set: "brewery", name: "A close pass across an old amber bottle and a paper medallion", camera: [-0.60, 1.65, 2.28], target: [-0.44, 1.35, 0.31], lens: 38, kind: "macroInsert", drift: 0.16 },
  { at: cue.brewing, set: "brewery", name: "Clear bottles travel across the bottling bench", camera: [0.84, 2.0, 3.46], target: [0.15, 1.32, 0.07], lens: 48, kind: "mediumGroup", drift: -0.41 },
  { at: cue.glass, set: "brewery", name: "The conveyor carries clear glass out of the shaded station", camera: [-1.45, 2.64, 2.12], target: [-0.16, 1.30, 0.14], lens: 50, kind: "macroInsert", drift: 0.41, endTarget: [0.16, 1.30, 0.14] },
  { at: cue.sunlight, set: "brewery", name: "Sunlight crosses the bench and shines through the exposed bottle", camera: [1.21, 1.58, 1.84], target: [0.42, 1.35, 0.25], lens: 45, kind: "macroInsert", drift: -0.19 },
  { at: cue.odor, set: "brewery", name: "The brewer recoils as the odor rises beside the bench", camera: [1.42, 1.74, 2.65], target: [0.52, 1.43, -0.25], lens: 44, kind: "reactionMCU", drift: -0.21 },
  { at: cue.uv, set: "lab", name: "A model sun sends blue-violet pulses into the demonstrator", camera: [-1.14, 1.96, 3.90], target: [-0.35, 1.43, 0], lens: 47, kind: "mediumGroup", drift: 0.29, transition: "whipZoomIn" },
  { at: cue.hops, set: "lab", name: "A cone of hops turns on a sample tray", camera: [0.96, 1.87, 2.14], target: [0.52, 1.13, 0.55], lens: 39, kind: "macroInsert", drift: -0.24 },
  { at: cue.strike, set: "lab", name: "The blue-violet pulses visibly pass through the clear bottle wall", camera: [-0.61, 1.49, 2.79], target: [-0.11, 1.37, 0], lens: 43, kind: "mediumClose", drift: 0.30 },
  { at: cue.reaction, set: "lab", name: "A sectional bottle reveals the reaction where light meets the beer", camera: [0.96, 1.48, 1.95], target: [0.04, 1.40, 0.01], lens: 42, kind: "macroInsert", drift: -0.17 },
  { at: cue.smell, set: "lab", name: "Sulfur-odor wisps emerge into the demonstration space", camera: [0.65, 1.58, 2.91], target: [0.22, 1.62, -0.02], lens: 44, kind: "mediumClose", drift: -0.27, push: -0.04 },
  { at: cue.recoil, set: "shop", name: "The friend pulls away from the clear sample", camera: [-1.24, 1.70, 2.53], target: [-0.45, 1.51, -0.02], lens: 50, kind: "reactionMCU", drift: 0.16, purpose: "comic_pause" },
  { at: cue.amber, set: "lab", name: "Amber rotates to camera and a pair of sunglasses clicks into place", camera: [0.36, 1.54, 2.62], target: [0, 1.36, 0.05], lens: 43, kind: "lowAngleHero", drift: -0.24, purpose: "payoff_reveal" },
  { at: cue.block, set: "lab", name: "The pulse stops at the amber wall and the liquid stays quiet", camera: [-1.20, 1.56, 2.10], target: [-0.20, 1.40, 0.04], lens: 47, kind: "macroInsert", drift: 0.23 },
  { at: cue.comparison, set: "lab", name: "Equal light pulses reach clear, green, and amber glass with different results", camera: [0.14, 2.12, 4.46], target: [0, 1.57, -0.02], lens: 52, kind: "mediumGroup", drift: -0.30 },
  { at: cue.delivery, set: "road", name: "A little delivery truck carries slatted cases under a bright midday sun", camera: [-1.30, 2.26, 4.97], target: [-0.38, 1.24, -0.14], lens: 59, kind: "establishingWide", drift: 0.80, endTarget: [0.55, 1.23, -0.08], transition: "whipPanRight", push: -0.028 },
  { at: cue.store, set: "shop", name: "A fresh amber bottle and a glass arrive back on the counter", camera: [1.01, 1.77, 2.64], target: [0.20, 1.36, 0.15], lens: 49, kind: "mediumClose", drift: -0.24 },
  { at: cue.loop, set: "shop", name: "The bottle pair matches the opening on the unfinished question", camera: [0.35, 1.78, 3.63], target: hookTarget, lens: 45, kind: "twoShot", drift: 0, purpose: "loop_bridge" },
];

const shots: ShotSpec[] = setups.map((s, i) => {
  const startSec = snap(s.at);
  const endSec = setups[i + 1] ? snap(setups[i + 1].at) : durationSec;
  const loop = s.purpose === "loop_bridge";
  const nextCam: Vec = loop ? hookCamera : [s.camera[0] + s.drift, s.camera[1] - 0.035, s.camera[2] - 0.09];
  return {
    id: i + 1, name: s.name, visualNewInfo: s.name, setId: s.set, startSec, endSec,
    target: s.target, targetEnd: s.endTarget, archetype: s.kind, fov: s.lens,
    narrativePurpose: s.purpose ?? "insert_proof", transitionIn: s.transition ?? "cut",
    lightPreset: "bright_day", holdStyle: "authored",
    pushRate: loop ? 0 : s.push ?? (s.set === "lab" ? 0.043 : 0.048),
    dofBlur: s.set === "lab" ? 2 : 4,
    subtitleTopPercent: 79,
    camPos: s.camera, camPosEnd: nextCam,
    keys: [
      { sec: startSec, camPos: s.camera, target: s.target, fov: s.lens },
      { sec: snap(startSec + (loop ? 0.10 : 0.40)), durSec: loop ? 0.63 : 0.82,
        camPos: nextCam, target: s.endTarget ?? s.target, fov: loop ? s.lens : s.lens - 0.6 },
    ],
  };
});

const base = {
  build: "lean", heightM: 1.65, hair: "sidePart", hairColor: "#29243c",
  skin: "#bc805b", top: "buttoned", topColor: "#e98562",
  accentColor: "#f8cc80", pantsColor: "#465066",
} as const;
const beat = (startSec: number, endSec: number, gesture: ActionBeat["gesture"],
  lookAt: ActionBeat["lookAt"], details: Partial<ActionBeat> = {}): ActionBeat =>
  ({ startSec, endSec, gesture, lookAt, ...details });

export const PLAN: EpisodePlanData = {
  slug: "brown-beer-bottles", fps: FPS, durationSec, shots,
  actors: [
    { character: { ...base, id: "friend" }, setId: "shop", initialPos: [-0.66, 0.25, -0.27],
      beats: [
        beat(0.38, 5.48, "pointForward", "leftBottle", { brow: "raised" }),
        beat(cue.hidden, cue.objection, "idle", "leftBottle", { rightHandSocket: "leftBottle", brow: "furrowed", mouth: "concentrate" }),
        beat(18.85, 20.93, "pointForward", "leftBottle", { brow: "raised" }),
        beat(58.36, 60.93, "shakeHead", "clearSample", { brow: "sad", mouth: "aweO", sweatDrop: true }),
      ] },
    { character: { ...base, id: "keeper", hair: "grandmaBun", skin: "#a87155",
        top: "apron", topColor: "#288c86", accentColor: "#ffe0a2" },
      setId: "shop", initialPos: [0.66, 0.25, -0.46],
      beats: [
        beat(8.2, 9.0, "shakeHead", [-0.66, 1.69, -0.27], { brow: "raised" }),
        beat(9.03, 10.1, "pointForward", "rightBottle"),
        beat(72.17, 73.37, "handOffProp", "rightBottle", { rightHandSocket: "rightBottle", mouth: "openLaugh" }),
        beat(73.40, 75.65, "nod", "freshGlass", { mouth: "openLaugh" }),
      ] },
    { character: { ...base, id: "brewer", top: "apron", topColor: "#688998", skin: "#b88363", accessory: "eyeglasses" },
      setId: "brewery", initialPos: [0.69, 0.24, -0.55],
      beats: [
        beat(27.2, 29.35, "crankSocket", "crank", { rightHandSocket: "crank", actionSec: 1.05, mouth: "concentrate" }),
        beat(33.96, 36.16, "idle", "sunBottle", { brow: "raised" }),
        beat(36.22, 39.9, "shakeHead", "sunBottle", { brow: "furrowed", mouth: "aweO", sweatDrop: true }),
      ] },
  ],
};
