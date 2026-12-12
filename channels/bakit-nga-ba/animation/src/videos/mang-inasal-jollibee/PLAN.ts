import timing from "../../../../../../productions/bakit-nga-ba/48-mang-inasal-jollibee/jesse-stress/timing.json";
import type { ActionBeat, ActorTrackSpec, EpisodePlanData, ShotSpec } from "../../engine";

export const FPS = 30;
export const FRAMES = Math.ceil(timing.duration_seconds * FPS);
export const expansionStart = 26.02;
export const expansionEnd = 29.23;
const durationSec = FRAMES / FPS;

type Vec = [number, number, number];
type SetId = "dining" | "rumor" | "iloilo" | "market" | "deal";
type Setup = [number, SetId, string, ShotSpec["archetype"], Vec, Vec, number];

const openingCam: Vec = [.02, 2.10, 4.25];
const openingFocus: Vec = [0, .73, .02];
const openingFov = 43;
const setups: Setup[] = [
  [0, "market", "Jollibee and Mang Inasal appear side by side with both logos visible", "establishingWide", openingCam, openingFocus, openingFov],
  [2.75, "dining", "A second helping teeters above the grilled chicken", "macroInsert", [.52, 1.66, 2.20], [.09, 1.12, .63], 34],
  [4.36, "rumor", "The cash drawer slides open below an imagined tower of free rice", "reactionMCU", [-.31, 1.78, 2.91], [.08, 1.32, .49], 38],
  [8.05, "deal", "Three stacks of gold land on the buyer's boardroom table", "lowAngleHero", [.16, 1.60, 2.74], [-.09, 1.09, .57], 38],
  [12.55, "market", "Two storefronts face the same street", "establishingWide", [.17, 2.21, 4.35], [0, .74, .05], 43],
  [16.02, "rumor", "The rumor travels as a diner gestures toward the empty drawer", "mediumClose", [-.52, 1.79, 3.08], [-.07, 1.39, .46], 39],
  [18.13, "iloilo", "A cook opens the small original Iloilo grill stall", "establishingWide", [.47, 2.04, 3.94], [0, 1.64, .01], 43],
  [23.43, "iloilo", "Chicken skewers turn over the charcoal beside a rice plate", "macroInsert", [.56, 1.67, 2.27], [.17, 1.09, .52], 38],
  [expansionStart, "market", "Mang Inasal branches pop up across the Philippines", "lowAngleHero", [-.83, 1.85, 3.44], [.13, .72, .13], 42],
  [expansionEnd, "deal", "The two restaurants come together across the negotiation table", "establishingWide", [.21, 2.33, 3.58], [0, 1.23, .04], 42],
  [32.34, "rumor", "The rumor reduces the deal to a pile of rice and an empty till", "macroInsert", [.29, 1.86, 2.06], [.04, 1.07, .61], 37],
  [37.15, "market", "The street scene returns and the fuller line comes into view", "establishingWide", [-.16, 2.35, 3.97], [0, .69, .04], 41],
  [40.37, "market", "A customer reaches the fork and turns toward the green restaurant", "mediumClose", [1.75, 1.64, 2.80], [0, .62, .19], 41],
  [42.82, "market", "The red restaurant's line shrinks as the green line grows", "establishingWide", [.46, 2.58, 4.2], [0, .59, .09], 40],
  [48.20, "market", "Customers continue crossing during the meal rush", "reactionMCU", [-1.22, 1.51, 2.49], [.12, .52, .25], 44],
  [51.66, "deal", "Both restaurants' price markers fall and their cash stacks sink", "macroInsert", [.06, 2.55, 2.74], [0, 1.08, .56], 42],
  [56.40, "deal", "The buyer pushes a fresh set of gold stacks toward the other side", "mediumClose", [-1.31, 1.65, 2.89], [-.01, 1.22, .49], 42],
  [59.43, "deal", "Seven of ten ownership tiles flip red on a signed sheet", "macroInsert", [.12, 2.63, 2.12], [0, 1.06, .49], 39],
  [62.36, "deal", "The three gold stacks arrive across the contract", "lowAngleHero", [1.48, 1.65, 2.68], [.23, 1.16, .46], 43],
  [64.07, "market", "A coin travels from the restaurant into the buyer's tray", "macroInsert", [.27, 2.16, 3.25], [0, .48, .32], 40],
  [67.10, "market", "More coins follow while customers keep using the same green entrance", "mediumClose", [-.56, 2.26, 3.74], [0, .52, .21], 42],
  [71.37, "dining", "The same diner slides their plate forward for more rice", "mediumClose", [-.25, 1.71, 2.83], [.01, 1.31, .45], 40],
  [74.80, "dining", "The rice paddle returns for the extra helping", "macroInsert", [.76, 1.65, 2.10], [.12, 1.15, .60], 36],
  [79.43, "market", "Return to the opening view of the two branded storefronts", "establishingWide", [-.04, 2.13, 4.36], openingFocus, openingFov],
];

const snap = (sec: number) => Math.round(sec * FPS) / FPS;
export const shots: ShotSpec[] = setups.map(([at, setId, name, archetype, camPos, target, fov], index) => {
  const startSec = snap(at);
  const endSec = index < setups.length - 1 ? snap(setups[index + 1][0]) : durationSec;
  const loop = index === setups.length - 1;
  const opening = index === 0;
  const camPosEnd: Vec = loop ? openingCam : opening ? [-.04, 2.09, 4.34] : [
    camPos[0] + (index % 2 ? -.16 : .16), camPos[1] - .036, camPos[2] - .15,
  ];
  return {
    id: index + 1, name, visualNewInfo: name, setId, startSec, endSec, archetype,
    camPos, camPosEnd, target, fov, transitionIn: "cut", lightPreset: setId === "market" || setId === "iloilo" ? "bright_day" : "window_day", holdStyle: "authored",
    narrativePurpose: opening ? "hook_mystery" : loop ? "loop_bridge" : index === 11 ? "payoff_reveal" : "insert_proof",
    dofBlur: archetype === "macroInsert" ? 3 : 2, pushRate: loop ? 0 : opening ? .018 : .033,
    keys: [{ sec: startSec, camPos, target, fov },
      { sec: startSec + 1 / FPS, durSec: endSec - startSec - 2 / FPS, camPos: camPosEnd, target, fov }],
  };
});

export const shotAt = (time: number) =>
  shots.find((shot) => time >= shot.startSec && time < shot.endSec)?.id ?? 1;

const customer = {
  build: "lean", heightM: 1.65, hair: "sidePart", hairColor: "#302635", skin: "#b97751",
  top: "buttoned", topColor: "#438e9c", accentColor: "#e7c26a", pantsColor: "#465970",
} as const;
const beat = (startSec: number, endSec: number, gesture: ActionBeat["gesture"],
  lookAt: ActionBeat["lookAt"], extra: Partial<ActionBeat> = {}): ActionBeat =>
  ({ startSec, endSec, gesture, lookAt, ...extra });

const actors: ActorTrackSpec[] = [
  { setId: "dining", character: { ...customer, id: "diner" }, initialPos: [-.29, .32, -.03],
    beats: [
      beat(2.74, 4.36, "idle", "meal", { brow: "raised", eye: "wide", mouth: "aweO" }),
      beat(71.37, 74.80, "handOffProp", "meal", { rightHandSocket: "plateRim" }),
      beat(74.8, 79.43, "nod", "meal"),
    ] },
  { setId: "rumor", character: { ...customer, id: "gossip", topColor: "#d88754", hair: "braids", build: "average" },
    initialPos: [-.40, .29, -.05],
    beats: [
      beat(4.36, 8.05, "pointForward", "till", { brow: "raised", mouth: "aweO" }),
      beat(16.02, 18.13, "shakeHead", "till", { brow: "furrowed", mouth: "concentrate" }),
      beat(32.34, 37.15, "pointForward", "till", { brow: "raised", mouth: "neutral" }),
    ] },
  { setId: "iloilo", character: { ...customer, id: "grill-cook", top: "apron", topColor: "#e4c757",
    hat: "bandana", hair: "shortCap", heightM: 1.72 },
    initialPos: [-.31, .05, -.12],
    beats: [
      beat(18.13, 23.43, "beckonWave", [.48, 1.53, 2.4]),
      beat(23.43, 26.02, "idle", "grill"),
    ] },
  { setId: "deal", character: { ...customer, id: "red-buyer", top: "jacket", topColor: "#c74249",
    hair: "pompadour", build: "broad", heightM: 1.73 },
    initialPos: [-.58, .02, -.07],
    beats: [
      beat(8.05, 12.55, "idle", "cash"),
      beat(29.23, 32.34, "pointForward", "contract"),
      beat(51.66, 56.4, "shakeHead", "cash", { brow: "furrowed", mouth: "concentrate" }),
      beat(56.4, 59.43, "handOffProp", "cash"),
      beat(59.43, 64.1, "nod", "contract"),
    ] },
  { setId: "deal", character: { ...customer, id: "green-owner", top: "jacket", topColor: "#4d8b64",
    hair: "balding", accessory: "eyeglasses", heightM: 1.68 },
    initialPos: [.58, .02, -.08],
    beats: [beat(29.23, 32.34, "nod", "contract"), beat(59.43, 64.1, "pointForward", "contract")],
  },
];

export const PLAN: EpisodePlanData = { ink: { distNear: 2, distFar: 9, widthFar: 2.8, farOpacity: .65 }, slug: "mang-inasal-jollibee", fps: FPS, durationSec, shots, actors };
