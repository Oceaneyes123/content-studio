import timing from "../../../../../../productions/bakit-nga-ba/46-hangin-sa-chippy/jesse-pronunciation/timing.json";
import type { ActionBeat, EpisodePlanData, ShotSpec } from "../../engine";

export const FPS = 30;
export const FRAMES = Math.ceil(timing.duration_seconds * FPS);
export const snap = (seconds: number) => Math.round(seconds * FPS) / FPS;

type Vec = [number, number, number];
type Setup = {
  at: number;
  set: "shop" | "market" | "plant" | "truck";
  name: string;
  camera: Vec;
  target: Vec;
  fov: number;
  kind: ShotSpec["archetype"];
  transition?: ShotSpec["transitionIn"];
  purpose?: ShotSpec["narrativePurpose"];
  endTarget?: Vec;
  endCamera?: Vec;
};

const hookCamera: Vec = [0.06, 1.79, 2.96];
const hookTarget: Vec = [-0.08, 1.66, 0.32];
const setups: Setup[] = [
  { at: 0, set: "shop", name: "The shopper questions the puffy Chippy pack", camera: hookCamera, target: hookTarget, fov: 41, kind: "twoShot", purpose: "hook_mystery" },
  { at: 3.72, set: "shop", name: "Rock the pack to reveal the headspace and let the chips settle", camera: [0.75, 1.90, 2.37], target: [0, 1.49, 0.45], fov: 33, kind: "macroInsert" },
  { at: 7.40, set: "market", name: "Imagined overfill presses a chip into the seam", camera: [-0.53, 1.45, 2.17], target: [0, 1.49, 0.47], fov: 35, kind: "macroInsert", transition: "whipZoomIn" },
  { at: 9.94, set: "market", name: "The imagined pack opens and only crumbs spill", camera: [0.72, 1.80, 2.55], target: [-0.16, 1.36, 0.46], endTarget: [-0.20, 1.10, 0.49], fov: 39, kind: "macroInsert" },
  { at: 13.80, set: "shop", name: "The intact bag has a clear chamber over the pile", camera: [-0.63, 1.85, 2.59], target: [0, 1.42, 0.45], fov: 38, kind: "lowAngleHero", purpose: "setup" },
  { at: 18.14, set: "market", name: "A shopper takes the red bag from a grocery shelf", camera: [-0.93, 1.81, 3.1], target: [-0.18, 1.43, 0], fov: 48, kind: "overTheShoulder", transition: "whipPanRight" },
  { at: 20.36, set: "market", name: "The hand presses the film and the pack springs back", camera: [0.54, 1.94, 2.30], target: [0, 1.49, 0.45], fov: 34, kind: "macroInsert" },
  { at: 23.42, set: "market", name: "Compare the cavity with the chips below it", camera: [-0.11, 1.54, 2.23], target: [0, 1.51, 0.47], endTarget: [0, 1.36, 0.47], fov: 34, kind: "macroInsert" },
  { at: 26.48, set: "market", name: "The skeptical shopper compares bag and coins", camera: [-0.87, 1.84, 2.57], target: [-0.17, 1.48, 0.24], fov: 40, kind: "reactionMCU" },
  { at: 29.58, set: "market", name: "Coins land beside the front weight label", camera: [0.35, 3.09, 1.77], target: [0, 1.11, 0.43], fov: 37, kind: "macroInsert" },
  { at: 32.20, set: "market", name: "A changing wrapper size leaves the scale needle steady", camera: [0.56, 1.61, 2.55], target: [0.02, 1.34, 0.37], fov: 40, kind: "macroInsert" },
  { at: 36.88, set: "plant", name: "Follow a chip portion along the packing line", camera: [1.09, 1.95, 3.50], target: [-0.16, 1.40, 0.05], fov: 42, kind: "mediumGroup", transition: "whipPanRight" },
  { at: 39.87, set: "plant", name: "Side cutaway reveals the packaging headspace", camera: [-0.22, 1.67, 2.13], target: [0, 1.48, 0.25], fov: 32, kind: "macroInsert" },
  { at: 40.96, set: "plant", name: "The nozzle flushes the bag and sealing jaws close", camera: [0.58, 2.03, 2.48], target: [0, 1.58, 0.27], fov: 39, kind: "macroInsert" },
  { at: 45.82, set: "plant", name: "Compare exposed chips with a sealed sample", camera: [0.10, 1.76, 3.05], target: [0, 1.48, 0.35], fov: 41, kind: "mediumGroup" },
  { at: 48.26, set: "plant", name: "Oxygen and moisture appear before the exposed chip bends", camera: [0.39, 1.99, 2.44], target: [-0.15, 1.81, 0.50], fov: 35, kind: "macroInsert" },
  { at: 52.88, set: "plant", name: "The sealed film keeps ambient moisture outside", camera: [-0.51, 1.58, 2.34], target: [0.06, 1.13, 0.46], fov: 36, kind: "macroInsert" },
  { at: 55.04, set: "plant", name: "A clean snap gives way to a shelf-time passage", camera: [0.36, 1.53, 2.68], target: [0, 1.54, 0.41], endTarget: [0.01, 1.44, 0.22], fov: 39, kind: "mediumClose" },
  { at: 60.52, set: "truck", name: "A padded block slows against the airbag analogy", camera: [0.37, 1.75, 3.03], target: [0, 1.40, 0.28], fov: 42, kind: "macroInsert", transition: "whipZoomIn" },
  { at: 64.42, set: "truck", name: "An upper carton settles onto supported carton corners", camera: [-0.63, 1.94, 4.06], target: [0, 1.45, 0.02], fov: 44, kind: "mediumGroup" },
  { at: 67.62, set: "truck", name: "The delivery truck travels from the plant to the store", camera: [0.26, 1.58, 5.48], target: [0, 1.31, 0], endCamera: [0.61, 1.73, 5.75], fov: 50, kind: "establishingWide", transition: "whipPanRight" },
  { at: 70.00, set: "truck", name: "A small knock compresses the bag wall and spares the chips", camera: [0.49, 1.74, 2.44], target: [0, 1.42, 0.43], fov: 37, kind: "macroInsert" },
  { at: 74.68, set: "shop", name: "An intact chip snaps at the sari-sari counter", camera: [-0.46, 1.75, 2.52], target: [-0.12, 1.47, 0.43], fov: 37, kind: "reactionMCU", purpose: "payoff_reveal" },
  { at: 78.72, set: "shop", name: "The shopkeeper slides in the unopened loop pack", camera: [0.57, 1.76, 2.47], target: [0.15, 1.52, 0.45], endTarget: hookTarget, endCamera: hookCamera, fov: 41, kind: "mediumClose" },
  { at: 80.90, set: "shop", name: "The unopened pack returns to the opening composition", camera: [0.10, 1.81, 3.00], target: hookTarget, endCamera: hookCamera, fov: 41, kind: "twoShot", purpose: "loop_bridge" },
];

const durationSec = FRAMES / FPS;
const shots: ShotSpec[] = setups.map((setup, i) => {
  const startSec = snap(setup.at);
  const endSec = i + 1 < setups.length ? snap(setups[i + 1].at) : durationSec;
  const loop = setup.purpose === "loop_bridge";
  const camPosEnd: Vec = setup.endCamera ?? [
    setup.camera[0] + (i % 2 ? -0.13 : 0.13), setup.camera[1] - 0.035, setup.camera[2] - 0.11,
  ];
  return {
    id: i + 1, name: setup.name, visualNewInfo: setup.name, setId: setup.set,
    startSec, endSec, archetype: setup.kind, transitionIn: setup.transition ?? "cut",
    narrativePurpose: setup.purpose ?? "insert_proof", lightPreset: "bright_day", holdStyle: "authored",
    pushRate: setup.endCamera ? 0 : 0.052, dofBlur: setup.kind === "macroInsert" ? 3 : 2,
    subtitleTopPercent: 79, fov: setup.fov, target: setup.target, targetEnd: setup.endTarget,
    camPos: setup.camera, camPosEnd,
    keys: [
      { sec: startSec, camPos: setup.camera, target: setup.target, fov: setup.fov },
      { sec: startSec + (loop ? .06 : .25), durSec: loop ? .66 : Math.min(.9, endSec - startSec - .3),
        camPos: camPosEnd, target: setup.endTarget ?? setup.target, fov: setup.fov },
    ],
  };
});

export const isShot = (t: number, first: number, last = first) =>
  t >= shots[first - 1].startSec && t < shots[last - 1].endSec;

const base = {
  build: "lean", heightM: 1.65, hair: "sidePart", hairColor: "#302638", skin: "#ba7755",
  top: "buttoned", topColor: "#258b83", accentColor: "#efc77a", pantsColor: "#344c69",
} as const;
const beat = (startSec: number, endSec: number, gesture: ActionBeat["gesture"],
  lookAt: ActionBeat["lookAt"], extra: Partial<ActionBeat> = {}): ActionBeat =>
  ({ startSec, endSec, gesture, lookAt, ...extra });

export const PLAN: EpisodePlanData = {
  slug: "chippy-headspace", fps: FPS, durationSec, shots,
  actors: [
    { character: { ...base, id: "counter-shopper" }, setId: "shop", initialPos: [-0.35, .49, -.10],
      beats: [
        beat(0, .78, "idle", "counterPack", { rightHandSocket: "counterGrip" }),
        beat(.78, 2.68, "idle", [0, 1.68, 2.7], { rightHandSocket: "counterGrip", brow: "furrowed" }),
        beat(2.68, 5.96, "idle", "counterPack", { rightHandSocket: "counterGrip", brow: "furrowed" }),
        beat(5.96, 7.39, "idle", [0, 1.68, 2.7], { rightHandSocket: "counterGrip", brow: "raised" }),
        beat(13.80, 18.13, "idle", "counterPack", { rightHandSocket: "counterGrip" }),
        beat(74.68, 78.72, "idle", "freshChip", { rightHandSocket: "freshChip", brow: "raised", mouth: "openLaugh" }),
        beat(79.62, durationSec, "idle", "counterPack", { rightHandSocket: "counterGrip" }),
      ] },
    { character: { ...base, id: "shopkeeper", hair: "grandmaBun", top: "apron", topColor: "#bd6751" },
      setId: "shop", initialPos: [.84, .30, -.42],
      waypoints: [{ sec: 74.67, pos: [.84, .30, -.42] }, { sec: 74.68, pos: [.54, .30, -.42] },
        { sec: 80.89, pos: [.54, .30, -.42] }, { sec: 80.90, pos: [.84, .30, -.42] }],
      beats: [
        beat(75.25, 77.7, "nod", "freshChip"),
        beat(78.72, 80.12, "handOffProp", "counterPack", { rightHandSocket: "shopkeeperGrip", actionSec: .88 }),
      ] },
    { character: { ...base, id: "aisle-shopper" }, setId: "market", initialPos: [-.42, .22, -.19],
      beats: [
        beat(7.4, 13.8, "idle", "marketPack", { rightHandSocket: "marketGrip", brow: "furrowed" }),
        beat(18.14, 20.35, "handOffProp", "marketPack", { rightHandSocket: "marketGrip", actionSec: .85 }),
        beat(20.36, 23.42, "idle", "marketPack", { rightHandSocket: "marketGrip", leftHandSocket: "marketSupport", mouth: "concentrate" }),
        beat(26.48, 29.58, "shakeHead", "marketPack", { rightHandSocket: "marketGrip", brow: "furrowed" }),
        beat(29.58, 32.2, "pointForward", "weightLine", { rightHandSocket: "weightLine", brow: "raised" }),
      ] },
    { character: { ...base, id: "other-shopper", topColor: "#d79351", hair: "grandmaBun" },
      setId: "market", initialPos: [.55, .18, -.78], beats: [
        beat(19.12, 20.36, "idle", "marketPack", { brow: "raised" }),
      ] },
    { character: { ...base, id: "operator", hair: "grandmaBun", top: "apron", topColor: "#557aa1", accessory: "eyeglasses" },
      setId: "plant", initialPos: [.66, .16, -.44], beats: [
        beat(37.25, 39.86, "idle", "plantPack", { rightHandSocket: "startButton" }),
        beat(42.16, 45.41, "idle", "plantPack", { rightHandSocket: "startButton", mouth: "concentrate" }),
        beat(50.59, 51.26, "idle", "softChip", { rightHandSocket: "softChip" }),
        beat(55.30, 56.20, "idle", "testChip", { rightHandSocket: "testChip" }),
      ] },
    { character: { ...base, id: "loader", topColor: "#e29b53" }, setId: "truck",
      initialPos: [3.6, .22, -.19],
      waypoints: [{ sec: 64.39, pos: [3.6, .22, -.19] }, { sec: 64.40, pos: [.78, .22, -.19] },
        { sec: 67.60, pos: [.78, .22, -.19] }, { sec: 67.61, pos: [3.6, .22, -.19] }],
      beats: [
        beat(64.60, 65.54, "handOffProp", "cartonHandle", { leftHandSocket: "cartonHandle" }),
      ] },
  ],
};
