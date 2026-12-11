import timing from "../../../../../../productions/bakit-nga-ba/47-maliit-na-bote-ng-yakult/jesse-pronunciation/timing.json";
import type { ActionBeat, EpisodePlanData, ShotSpec } from "../../engine";

export const FPS = 30;
export const FRAMES = Math.ceil(timing.duration_seconds * FPS);
const durationSec = FRAMES / FPS;

type Vec = [number, number, number];
type Set = "grocery" | "kitchen" | "lab" | "closeup";
type Setup = [number, Set, string, ShotSpec["archetype"], Vec, Vec, number, ShotSpec["transitionIn"]?];
const openingCamera: Vec = [.21, 1.76, 2.41];
const openingTarget: Vec = [-.12, 1.50, .46];
const setups: Setup[] = [
  [0, "grocery", "A skeptical shopper lifts the familiar little bottle", "mediumClose", openingCamera, openingTarget, 38],
  [2.54, "grocery", "The bottle looks tiny alongside the tall cartons", "macroInsert", [.79, 1.66, 1.91], [.15, 1.42, .46], 33, "matchFollow"],
  [4.36, "grocery", "The shopper searches the chilled shelf for a larger bottle", "overTheShoulder", [-.90, 1.93, 3.36], [.12, 1.66, -.18], 40],
  [6.47, "kitchen", "An imagined pitcher dominates the countertop", "lowAngleHero", [.23, 1.74, 3.05], [.18, 1.54, .43], 39, "whipZoomIn"],
  [9.70, "kitchen", "A reaching hand stops above the imagined pitcher", "reactionMCU", [-.75, 1.94, 3.08], [-.14, 1.64, .24], 38],
  [13.45, "grocery", "The foil and molded waist come into focus", "macroInsert", [-.65, 1.73, 1.99], [.04, 1.44, .54], 35],
  [17.04, "kitchen", "An empty glass slides forward", "mediumClose", [-.46, 1.91, 2.71], [-.24, 1.41, .54], 36],
  [19.96, "kitchen", "A cream-colored stream rises inside the glass", "macroInsert", [.62, 1.86, 2.08], [-.23, 1.37, .53], 35],
  [23.36, "kitchen", "The shopper admires the glass and imagines taking a sip", "reactionMCU", [-.72, 1.74, 2.72], [-.33, 1.56, .32], 38],
  [26.18, "grocery", "Two coins turn the shopper's gaze back to the pack", "mediumClose", [-.62, 1.88, 2.73], [-.12, 1.51, .40], 40],
  [28.80, "grocery", "Five foil caps count out a pack on the counter", "macroInsert", [.09, 2.92, 2.70], [.05, 1.35, .61], 41, "matchFollow"],
  [32.70, "lab", "The reveal cuts to an illustrative early fermentation bench", "establishingWide", [.66, 2.13, 3.73], [.08, 1.56, .10], 42, "whipPanRight"],
  [35.74, "lab", "The scientist peers into the microscope", "mediumClose", [-.88, 1.88, 2.87], [-.21, 1.64, .17], 37],
  [38.63, "lab", "A pipette adds a sample beside one bottle", "macroInsert", [.57, 1.83, 2.36], [.17, 1.39, .50], 34, "matchFollow"],
  [41.00, "lab", "The small bottle turns beside its measured sample", "lowAngleHero", [.29, 1.57, 2.59], [.17, 1.46, .52], 37],
  [43.58, "closeup", "Schematic live cultures drift under a microscope", "macroInsert", [0, 1.66, 2.52], [0, 1.56, .1], 37, "whipZoomIn"],
  [46.18, "kitchen", "An imagined pitcher goes into the fridge", "establishingWide", [1.22, 1.94, 3.69], [.43, 1.55, .12], 42],
  [49.18, "kitchen", "Repeated trips open and close the fridge and pitcher", "mediumClose", [1.64, 1.86, 3.16], [.62, 1.58, .19], 39],
  [50.80, "closeup", "Airborne particles drift in through the open mouth", "macroInsert", [.35, 1.96, 2.63], [.04, 1.65, .02], 37],
  [53.28, "closeup", "A used glass adds a second path into the imagined container", "mediumClose", [-.82, 1.70, 2.63], [.03, 1.48, .1], 39],
  [55.03, "closeup", "The two particle types mix in the exposed liquid", "macroInsert", [.28, 1.53, 2.46], [.11, 1.39, .13], 36],
  [58.14, "lab", "One small sealed serving sits on the bench", "lowAngleHero", [-.48, 1.63, 2.40], [-.10, 1.36, .52], 37],
  [62.98, "kitchen", "Sugar cubes accumulate beside the imagined large serving", "macroInsert", [.29, 2.33, 2.75], [.04, 1.43, .53], 39],
  [67.40, "grocery", "The shopper peels the foil and finishes the small serving", "mediumClose", [-.62, 1.76, 2.52], [-.12, 1.55, .37], 39],
  [70.65, "grocery", "An unopened bottle slides into the opening grip", "overTheShoulder", [.61, 1.92, 2.48], [-.04, 1.48, .49], 39],
  [72.70, "grocery", "The hand, bottle and camera return to the opening pose", "mediumClose", [.34, 1.78, 2.45], openingTarget, 38, "matchFollow"],
];

const snap = (sec: number) => Math.round(sec * FPS) / FPS;
const shots: ShotSpec[] = setups.map(([at, setId, name, archetype, camPos, target, fov, transitionIn], idx) => {
  const startSec = snap(at);
  const endSec = idx + 1 < setups.length ? snap(setups[idx + 1][0]) : durationSec;
  const loop = idx === setups.length - 1;
  const camPosEnd: Vec = loop ? openingCamera : [
    camPos[0] + (idx % 2 ? -.14 : .14), camPos[1] - .034, camPos[2] - .13,
  ];
  return {
    id: idx + 1, name, visualNewInfo: name, setId, startSec, endSec, archetype, camPos, camPosEnd,
    fov, target, transitionIn: transitionIn ?? "cut", lightPreset: "bright_day", holdStyle: "authored",
    narrativePurpose: idx === 0 ? "hook_mystery" : loop ? "loop_bridge" : idx === 11 ? "payoff_reveal" : "insert_proof",
    dofBlur: archetype === "macroInsert" ? 3 : 2, pushRate: loop ? 0 : .038, subtitleTopPercent: 79,
    keys: [
      { sec: startSec, camPos, target, fov },
      { sec: startSec + .12, durSec: Math.min(loop ? .60 : 1.25, endSec - startSec - .16), camPos: camPosEnd, target, fov },
    ],
  };
});

export function shotAt(t: number) {
  return shots.find((shot) => t >= shot.startSec && t < shot.endSec)?.id ?? 1;
}

const shopper = {
  build: "lean", heightM: 1.61, hair: "sidePart", hairColor: "#322833", skin: "#b97855",
  top: "buttoned", topColor: "#297f8f", accentColor: "#efc77a", pantsColor: "#3e4a64",
} as const;
const beat = (startSec: number, endSec: number, lookAt: ActionBeat["lookAt"],
  extra: Partial<ActionBeat> = {}): ActionBeat => ({ startSec, endSec, gesture: "idle", lookAt, ...extra });

export const PLAN: EpisodePlanData = {
  slug: "yakult-bottle", fps: FPS, durationSec, shots,
  actors: [
    { setId: "grocery", character: { ...shopper, id: "grocery-shopper" }, initialPos: [-.35, .40, .08],
      beats: [
        beat(-.10, 2.54, "bottle", { rightHandSocket: "grip", brow: "furrowed" }),
        beat(2.54, 4.37, "bottle", { rightHandSocket: "grip" }),
        beat(4.37, 6.47, [.45, 1.83, -.67], { brow: "raised" }),
        beat(13.45, 17.04, "bottle", { rightHandSocket: "grip" }),
        beat(26.18, 28.8, "coins", { brow: "furrowed" }),
        beat(28.8, 32.70, "pack", { gesture: "pointForward", rightHandSocket: "pack" }),
        beat(67.4, 70.65, "bottle", { rightHandSocket: "grip", leftHandSocket: "foil" }),
        beat(70.65, 72.7, "bottle", { rightHandSocket: "grip", brow: "raised" }),
        beat(72.7, durationSec, "bottle", { rightHandSocket: "grip", brow: "furrowed" }),
      ] },
    { setId: "kitchen", character: { ...shopper, id: "kitchen-shopper" }, initialPos: [-.57, .26, -.18],
      beats: [
        beat(6.47, 9.7, "pitcher", { brow: "raised" }),
        beat(9.7, 13.45, "pitcher", { rightHandSocket: "reach", brow: "furrowed" }),
        beat(17.04, 19.96, "glass", { rightHandSocket: "glass" }),
        beat(19.96, 23.36, "glass", { rightHandSocket: "pourGrip" }),
        beat(23.36, 24.42, "glass", { rightHandSocket: "glass", brow: "raised" }),
        beat(46.18, 50.8, "fridge", { gesture: "pointForward" }),
        beat(62.98, 67.4, "sugar", { brow: "raised" }),
      ] },
    { setId: "lab", character: { ...shopper, id: "scientist", accessory: "eyeglasses", topColor: "#e8e4d5",
        hairColor: "#3a3131", pantsColor: "#3c555e" }, initialPos: [-.37, .34, -.05],
      beats: [
        beat(32.7, 35.74, "scope", { gesture: "nod" }),
        beat(35.74, 38.63, "scope", { rightHandSocket: "focus", mouth: "concentrate" }),
        beat(38.63, 41, "sample", { rightHandSocket: "pipette", brow: "furrowed" }),
        beat(41, 43.58, "serving", { gesture: "nod" }),
        beat(58.14, 62.98, "serving", { gesture: "pointForward" }),
      ] },
  ],
};
