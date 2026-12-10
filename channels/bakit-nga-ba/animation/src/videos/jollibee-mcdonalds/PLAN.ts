import timing from "../../../../../../productions/bakit-nga-ba/44-jollibee-mcdonalds/jesse-stress/timing.json";
import type { ActionBeat, EpisodePlanData, ShotSpec } from "../../engine";

export const FPS = 30;
export const FRAMES = Math.ceil(timing.duration_seconds * FPS);
const durationSec = FRAMES / FPS;
const snap = (sec: number) => Math.round(sec * FPS) / FPS;
const v = (x: number, y: number, z: number): [number, number, number] => [x, y, z];

const entrance = v(0.18, 2.05, 7.20);
const entranceTarget = v(0.0, 1.85, -0.5);

export const cue = {
  hook: 0,
  feud: 5.48,
  bankrupt: 7.72,
  question: 13.24,
  misconception: 17.10,
  rivals: 19.12,
  stealing: 22.42,
  follow: 25.14,
  split: 30.36,
  hotelling: 33.90,
  research: 38.84,
  traffic: 43.60,
  freeInfo: 47.18,
  viceVersa: 53.28,
  destination: 56.18,
  undecided: 59.96,
  foodCourt: 63.78,
  moreCustomers: 69.26,
  business: 74.64,
  loop: 80.10,
};

type Shot = {
  at: number;
  set: string;
  name: string;
  target: ReturnType<typeof v>;
  camera: ReturnType<typeof v>;
  archetype: ShotSpec["archetype"];
  fov?: number;
  slide?: number;
  transition?: ShotSpec["transitionIn"];
  purpose?: ShotSpec["narrativePurpose"];
  push?: number;
  move?: {
    at: number;
    duration: number;
    target?: ReturnType<typeof v>;
    camera?: ReturnType<typeof v>;
    fov?: number;
    roll?: number;
  };
};

const shots: Shot[] = [
  {
    at: cue.hook, archetype: "establishingWide", set: "corner",
    name: "Jollibee and McDonald's standing side by side on a busy street corner",
    target: entranceTarget, camera: entrance, fov: 58, purpose: "hook_mystery", push: 0.045,
    move: { at: 1.56, duration: 1.6, target: v(0.25, 1.92, -0.4), camera: v(-0.22, 2.02, 6.65), fov: 55 },
  },
  {
    at: cue.feud, archetype: "twoShot", set: "corner",
    name: "Angled 3/4 two-shot of rival store managers glaring at each other",
    target: v(0.0, 1.32, 0.92), camera: v(-1.25, 1.56, 3.65), fov: 44, transition: "whipZoomIn",
  },
  {
    at: cue.bankrupt, archetype: "macroInsert", set: "boardroom",
    name: "Stacks of cash and a collapsing coin tower representing billions per branch",
    target: v(-0.72, 1.06, 0.15), camera: v(-0.98, 1.72, 1.65), fov: 37, transition: "whipPanRight",
    move: { at: 9.74, duration: 1.1, target: v(-0.55, 1.08, 0.12), camera: v(-0.62, 1.68, 1.55), fov: 35 },
  },
  {
    at: cue.question, archetype: "lowAngleHero", set: "corner",
    name: "Low angle sweeping across both towering Jollibee and Golden Arches pylon signs",
    target: v(-0.35, 2.75, 0.25), camera: v(-0.85, 0.85, 5.40), fov: 54, transition: "whipPanLeft", purpose: "setup",
    move: { at: 14.40, duration: 1.5, target: v(0.35, 2.75, 0.25), camera: v(0.85, 0.85, 5.40), fov: 54 },
  },
  {
    at: cue.misconception, archetype: "mediumClose", set: "corner",
    name: "A puzzled passerby looking up at both fast-food giants",
    target: v(-0.95, 1.58, 0.45), camera: v(-2.10, 1.52, 3.45), fov: 44, slide: 0.18,
  },
  {
    at: cue.rivals, archetype: "macroInsert", set: "corner",
    name: "Sweep across the Jollibee bee logo and the McDonald's Golden Arches fascia",
    target: v(-1.04, 2.15, -0.15), camera: v(-1.04, 2.08, 3.65), fov: 44,
    move: { at: 20.42, duration: 1.0, target: v(1.04, 2.15, -0.15), camera: v(1.04, 2.08, 3.65), fov: 44 },
  },
  {
    at: cue.stealing, archetype: "twoShot", set: "corner",
    name: "Both managers waving from a 3/4 angle to pull the customer toward their door",
    target: v(0.0, 1.32, 1.05), camera: v(1.35, 1.62, 3.95), fov: 44, slide: -0.22,
  },
  {
    at: cue.follow, archetype: "birdsEyeOverhead", set: "model",
    name: "Tabletop diorama: rival store slides right beside the first store on the corner",
    target: v(0.0, 1.05, 0.0), camera: v(0.75, 2.35, 2.25), fov: 42, transition: "whipZoomIn",
  },
  {
    at: cue.split, archetype: "macroInsert", set: "model",
    name: "A large gold coin on the tabletop splits cleanly down the middle",
    target: v(0.0, 1.05, 0.48), camera: v(-0.35, 1.68, 1.65), fov: 34,
  },
  {
    at: cue.hotelling, archetype: "mediumGroup", set: "model",
    name: "Hotelling's Law linear street: two kiosks slide from opposite ends to the center",
    target: v(0.0, 1.12, -0.05), camera: v(0.12, 1.98, 3.20), fov: 47, transition: "whipZoomIn", purpose: "payoff_reveal",
    move: { at: 35.14, duration: 1.4, target: v(0.0, 1.15, -0.05), camera: v(-0.18, 1.88, 2.75), fov: 43 },
  },
  {
    at: cue.research, archetype: "mediumGroup", set: "boardroom",
    name: "Analyst at the conference table studying location research and budgets",
    target: v(-0.10, 1.28, -0.05), camera: v(0.45, 2.05, 2.35), fov: 43, transition: "whipPanRight",
  },
  {
    at: cue.traffic, archetype: "macroInsert", set: "boardroom",
    name: "Close-up of the city foot-traffic map with glowing hotspot pins and crowd markers",
    target: v(0.12, 1.00, 0.02), camera: v(0.32, 1.88, 1.48), fov: 38,
  },
  {
    at: cue.freeInfo, archetype: "mediumClose", set: "model",
    name: "Jollibee opens on the corner and McDonald's immediately follows next door",
    target: v(-0.05, 1.12, 0.05), camera: v(-0.70, 1.88, 2.15), fov: 39, transition: "matchFollow",
    move: { at: 50.02, duration: 1.1, target: v(0.22, 1.12, 0.05), camera: v(0.55, 1.84, 2.08), fov: 38 },
  },
  {
    at: cue.viceVersa, archetype: "mediumClose", set: "model",
    name: "Reverse scenario: McDonald's opens first and Jollibee slides in beside it",
    target: v(0.05, 1.12, 0.05), camera: v(0.72, 1.86, 2.12), fov: 39,
  },
  {
    at: cue.destination, archetype: "establishingWide", set: "corner",
    name: "The corner transforms into a bustling instant food destination",
    target: v(0.0, 1.55, 0.25), camera: v(-0.65, 2.02, 5.95), fov: 50, transition: "whipPanLeft",
  },
  {
    at: cue.undecided, archetype: "twoShot", set: "corner",
    name: "Hungry friends on the sidewalk looking back and forth between both choices",
    target: v(-0.05, 1.32, 1.25), camera: v(-1.10, 1.54, 3.65), fov: 43, slide: 0.20,
  },
  {
    at: cue.foodCourt, archetype: "mediumGroup", set: "corner",
    name: "Customers happily choosing between both storefronts like a mini food court",
    target: v(0.15, 1.48, 0.45), camera: v(-1.55, 1.68, 4.45), fov: 47, purpose: "payoff_reveal",
  },
  {
    at: cue.moreCustomers, archetype: "birdsEyeOverhead", set: "model",
    name: "Comparison showing a bigger crowd flocking to side-by-side stores than solo stores",
    target: v(0.0, 1.05, 0.0), camera: v(-0.45, 2.38, 2.30), fov: 42, transition: "whipZoomIn",
  },
  {
    at: cue.business, archetype: "mediumClose", set: "corner",
    name: "Both managers give a friendly nod and high-five in pure business strategy",
    target: v(0.0, 1.35, 0.92), camera: v(1.15, 1.58, 3.35), fov: 43, slide: -0.20,
  },
  {
    at: cue.loop, archetype: "establishingWide", set: "corner",
    name: "Return to the opening corner view for a seamless loop",
    target: entranceTarget, camera: v(0.28, 2.08, 7.35), fov: 58, purpose: "loop_bridge",
  },
];

const plannedShots: ShotSpec[] = shots.map((shot, i) => {
  const startSec = snap(shot.at);
  const endSec = shots[i + 1] ? snap(shots[i + 1].at) : durationSec;
  const loop = shot.purpose === "loop_bridge";
  const slide = shot.slide ?? 0.20;
  const move = shot.move;
  const camPosEnd = loop
    ? entrance
    : move?.camera ?? v(shot.camera[0] + slide, shot.camera[1] - 0.02, shot.camera[2] - 0.045);
  const targetEnd = move?.target ?? shot.target;
  const glideStart = loop
    ? startSec + 0.08
    : move
      ? snap(move.at)
      : snap(startSec + Math.min(0.66, (endSec - startSec) * 0.31));
  const glideDuration = Math.max(0.2, Math.min(move?.duration ?? 0.78, endSec - glideStart - 1 / FPS));
  const fov = shot.fov ?? 42;
  return {
    id: i + 1,
    name: shot.name,
    setId: shot.set,
    startSec,
    endSec,
    target: shot.target,
    targetEnd,
    archetype: shot.archetype,
    narrativePurpose: shot.purpose ?? "insert_proof",
    visualNewInfo: shot.name,
    transitionIn: shot.transition ?? "cut",
    lightPreset: "bright_day",
    camPos: shot.camera,
    camPosEnd,
    fov,
    holdStyle: "authored",
    pushRate: loop ? 0 : shot.push ?? 0.048,
    dofBlur: 2,
    keys: [
      { sec: startSec, camPos: shot.camera, target: shot.target, fov },
      {
        sec: glideStart,
        durSec: glideDuration,
        camPos: camPosEnd,
        target: targetEnd,
        fov: loop ? fov : move?.fov ?? fov - 0.8,
        roll: move?.roll ?? 0,
      },
    ],
  };
});

const baseChar = {
  id: "customer1",
  build: "lean",
  heightM: 1.66,
  hair: "sidePart",
  hairColor: "#2f243a",
  skin: "#bc815e",
  top: "buttoned",
  topColor: "#3d6b99",
  accentColor: "#efc06d",
  pantsColor: "#464059",
} as const;

const beat = (
  startSec: number,
  endSec: number,
  gesture: ActionBeat["gesture"],
  lookAt: ActionBeat["lookAt"],
  opts?: Partial<ActionBeat>,
): ActionBeat => ({
  startSec,
  endSec,
  gesture,
  lookAt,
  mouth: gesture === "pointForward" || gesture === "cheerHandsUp" ? "aweO" : "neutral",
  brow: "neutral",
  ...opts,
});

export const PLAN: EpisodePlanData = {
  slug: "jollibee-mcdonalds",
  fps: FPS,
  durationSec,
  shots: plannedShots,
  actors: [
    {
      character: {
        ...baseChar,
        id: "beeManager",
        top: "apron",
        topColor: "#d6303d",
        accentColor: "#f8d45c",
        pantsColor: "#38324a",
      },
      setId: "corner",
      initialPos: v(-0.58, 0, 0.92),
      beats: [
        beat(cue.hook, cue.feud, "beckonWave", v(0.58, 1.45, 0.92)),
        beat(cue.feud, cue.bankrupt, "shakeHead", v(0.58, 1.45, 0.92), { brow: "furrowed", mouth: "concentrate" }),
        beat(cue.stealing, cue.follow, "beckonWave", v(0.0, 1.40, 1.25), { mouth: "openLaugh" }),
        beat(cue.business, cue.loop, "highFive", v(0.58, 1.45, 0.92), { mouth: "openLaugh", brow: "raised" }),
      ],
    },
    {
      character: {
        ...baseChar,
        id: "mcManager",
        hair: "pompadour",
        skin: "#c9916a",
        top: "apron",
        topColor: "#f0b83a",
        accentColor: "#c82d38",
        pantsColor: "#343242",
      },
      setId: "corner",
      initialPos: v(0.58, 0, 0.92),
      beats: [
        beat(cue.hook, cue.feud, "beckonWave", v(-0.58, 1.45, 0.92)),
        beat(cue.feud, cue.bankrupt, "shakeHead", v(-0.58, 1.45, 0.92), { brow: "furrowed", mouth: "concentrate" }),
        beat(cue.stealing, cue.follow, "beckonWave", v(0.0, 1.40, 1.25), { mouth: "openLaugh" }),
        beat(cue.business, cue.loop, "highFive", v(-0.58, 1.45, 0.92), { mouth: "openLaugh", brow: "raised" }),
      ],
    },
    {
      character: {
        ...baseChar,
        id: "customer1",
        hair: "grandmaBun",
        skin: "#b37653",
        top: "jacket",
        topColor: "#48849a",
        pantsColor: "#3e465c",
      },
      setId: "corner",
      initialPos: v(-1.25, 0, 1.32),
      waypoints: [
        { sec: cue.stealing - 0.1, pos: v(-0.05, 0, 1.32) },
        { sec: cue.destination, pos: v(-0.32, 0, 1.32) },
        { sec: cue.business - 0.1, pos: v(-1.35, 0, 1.32) },
      ],
      beats: [
        beat(cue.misconception, cue.rivals, "pointUp", v(-1.04, 2.15, -0.10), { brow: "sad" }),
        beat(cue.destination, cue.undecided, "excitedHop", v(-1.04, 1.80, -0.10), { mouth: "openLaugh" }),
        beat(cue.undecided, cue.foodCourt, "shakeHead", v(1.04, 1.80, -0.10), { sweatDrop: true, brow: "sad" }),
        beat(cue.foodCourt, cue.moreCustomers, "cheerHandsUp", v(0.20, 1.80, -0.10), { mouth: "openLaugh" }),
      ],
    },
    {
      character: {
        ...baseChar,
        id: "customer2",
        hair: "braids",
        skin: "#9f6449",
        top: "buttoned",
        topColor: "#ec8d62",
        pantsColor: "#466862",
      },
      setId: "corner",
      initialPos: v(1.35, 0, 1.32),
      waypoints: [
        { sec: cue.destination, pos: v(0.32, 0, 1.32) },
        { sec: cue.business - 0.1, pos: v(1.35, 0, 1.32) },
      ],
      beats: [
        beat(cue.destination, cue.undecided, "pointForward", v(1.10, 1.80, -0.10), { mouth: "openLaugh" }),
        beat(cue.undecided, cue.foodCourt, "pointForward", v(-0.48, 1.40, 1.25)),
        beat(cue.foodCourt, cue.moreCustomers, "cheerHandsUp", v(-1.10, 1.80, -0.10), { mouth: "openLaugh" }),
      ],
    },
    {
      character: {
        ...baseChar,
        id: "analyst",
        hair: "sidePart",
        accessory: "eyeglasses",
        top: "buttoned",
        topColor: "#3c5f8a",
        accentColor: "#f3c769",
      },
      setId: "boardroom",
      initialPos: v(-0.62, 0, -0.58),
      beats: [
        beat(cue.research, cue.traffic, "pointForward", v(0.05, 1.02, 0.05), { mouth: "aweO" }),
      ],
    },
  ],
};
