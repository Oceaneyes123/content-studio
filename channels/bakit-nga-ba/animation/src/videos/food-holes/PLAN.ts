import type { ActionBeat, EpisodePlanData, ShotSpec } from "../../engine";
import timing from "../../../../../../productions/bakit-nga-ba/42-butas-ng-donut-at-skyflakes/jesse-stress/timing.json";

export const FPS = 30;
export const FRAMES = Math.ceil(timing.duration_seconds * FPS);
const durationSec = FRAMES / FPS;
const snap = (sec: number) => Math.round(sec * FPS) / FPS;
const v = (x: number, y: number, z: number): [number, number, number] => [x, y, z];

export const cue = {
  cracker: 3.38, doubt: 6.12, rawCenter: 7.80, puffHook: 9.90, bridge: 11.93,
  history: 15.12, bakery: 19.63, oil: 24.62, cutaway: 27.74, captain: 33.87,
  punch: 38.85, contact: 41.02, ringFry: 43.95, crispCut: 47.93,
  factory: 51.53, closeDock: 54.28, roll: 55.80, vent: 61.02,
  swell: 65.45, scorch: 69.30, flat: 72.05, snap: 75.35, loop: 78.24,
};

const donut = v(-.29, 1.13, .02);
const cracker = v(.31, 1.05, .05);
const opening = v(-.70, 1.89, 1.22);
type Shot = {
  at: number; set: string; name: string; subject: ReturnType<typeof v>;
  camera: ReturnType<typeof v>; archetype?: ShotSpec["archetype"];
  purpose?: ShotSpec["narrativePurpose"]; transition?: ShotSpec["transitionIn"];
  fov?: number; slide?: number;
};

const shots: Shot[] = [
  {at: 0, set: "counter", name: "Follow the glaze around the open center", subject: donut, camera: opening, purpose: "hook_mystery"},
  {at: cue.cracker, set: "counter", name: "Rake light across the cracker pinholes", subject: cracker, camera: v(.77, 1.64, 1.16), fov: 33, slide: -.18},
  {at: cue.doubt, set: "counter", name: "The host points between the two snacks", subject: v(.01, 1.35, -.38), camera: v(-.34, 1.82, 2.52), archetype: "reactionMCU", fov: 41},
  {at: cue.rawCenter, set: "proof", name: "The browned outside hides a doughy core", subject: v(-.33, 1.21, .14), camera: v(-.62, 1.65, 1.55), purpose: "escalation", transition: "whipZoomIn"},
  {at: cue.puffHook, set: "oven", name: "A cracker swells into a pillow", subject: v(.36, 1.17, .18), camera: v(.84, 1.56, 1.57), purpose: "comic_pause", slide: -.19},
  {at: cue.bridge, set: "counter", name: "The host lines up both clues", subject: v(0, 1.23, -.26), camera: v(.45, 2.03, 2.42), archetype: "mediumGroup", fov: 43},
  {at: cue.history, set: "galley", name: "Sea and rigging frame the historic galley", subject: v(-.04, 1.36, -.55), camera: v(-.89, 2, 3.01), archetype: "establishingWide", purpose: "setup", transition: "whipPanRight", fov: 43},
  {at: cue.bakery, set: "galley", name: "A baker presents round lumps of dough", subject: v(-.32, 1.13, .01), camera: v(-.84, 1.74, 1.53), fov: 37},
  {at: cue.oil, set: "galley", name: "Solid dough drops into bubbling oil", subject: v(.35, 1.10, -.1), camera: v(.71, 1.90, 1.49), fov: 36, slide: -.21},
  {at: cue.cutaway, set: "proof", name: "The cut face exposes what the crust concealed", subject: v(-.34, 1.22, .13), camera: v(-.04, 1.66, 1.48), purpose: "escalation", transition: "whipZoomIn", slide: -.22},
  {at: cue.captain, set: "galley", name: "The captain spots the pepper-tin lid", subject: v(.47, 1.44, -.45), camera: v(.85, 1.83, 2.41), archetype: "reactionMCU", fov: 38, slide: -.23},
  {at: cue.punch, set: "galley", name: "The lid punches through and lifts the dough plug", subject: v(-.31, 1.13, .12), camera: v(-.64, 1.79, 1.37), fov: 32},
  {at: cue.ringFry, set: "galley", name: "Oil bubbles inside the ring as well as around it", subject: v(.35, 1.09, -.1), camera: v(.76, 1.97, 1.42), purpose: "payoff_reveal", fov: 34, slide: -.25},
  {at: cue.crispCut, set: "proof", name: "The ring exposes two evenly cooked cut faces", subject: v(.34, 1.22, .14), camera: v(.70, 1.61, 1.72), purpose: "payoff_reveal", fov: 43, slide: -.24},
  {at: cue.factory, set: "factory", name: "A worker checks the cracker line", subject: v(0, 1.37, -.36), camera: v(.48, 1.96, 2.52), archetype: "mediumGroup", purpose: "setup", transition: "whipPanLeft", fov: 44, slide: -.28},
  {at: cue.closeDock, set: "factory", name: "The protruding pins and plain dough approach", subject: v(-.10, 1.27, -.13), camera: v(-.59, 1.71, 1.44), fov: 35},
  {at: cue.roll, set: "factory", name: "Each line of holes emerges from under the roller", subject: v(.09, 1.10, -.03), camera: v(.58, 1.78, 1.31), fov: 36, slide: -.21},
  {at: cue.vent, set: "oven", name: "Steam rises from the individual docking holes", subject: v(-.37, 1.25, .12), camera: v(-.62, 1.64, 1.52), transition: "whipPanRight"},
  {at: cue.swell, set: "oven", name: "A trapped pocket balloons the undocked dough", subject: v(.37, 1.27, .12), camera: v(.80, 1.59, 1.57), purpose: "escalation", slide: -.24},
  {at: cue.scorch, set: "oven", name: "The thin raised skin browns and breaks", subject: v(.37, 1.27, .12), camera: v(.20, 1.76, 1.34), fov: 35},
  {at: cue.flat, set: "oven", name: "Vented and unvented crackers share the same tray", subject: v(0, 1.17, .16), camera: v(-.11, 2.18, 2.49), purpose: "payoff_reveal", fov: 51},
  {at: cue.snap, set: "counter", name: "The flat cracker snaps cleanly at the counter", subject: cracker, camera: v(.43, 1.64, 1.22), purpose: "payoff_reveal", transition: "matchFollow", fov: 34, slide: -.13},
  {at: cue.loop, set: "counter", name: "Return to the opening angle on the donut hole", subject: donut, camera: v(-.52, 1.93, 1.27), purpose: "loop_bridge"},
];

const plannedShots: ShotSpec[] = shots.map((shot, i) => {
  const { camera, subject } = shot;
  const startSec = snap(shot.at);
  const endSec = shots[i + 1] ? snap(shots[i + 1].at) : durationSec;
  const loop = shot.purpose === "loop_bridge";
  const slide = shot.slide ?? .18;
  const fov = shot.fov ?? 38;
  const endCamera = loop ? opening : v(camera[0] + slide, camera[1] - .035, camera[2] - .055);
  return {
    id: i + 1, name: shot.name, setId: shot.set, startSec, endSec,
    archetype: shot.archetype ?? "macroInsert", narrativePurpose: shot.purpose ?? "insert_proof",
    visualNewInfo: shot.name, transitionIn: shot.transition ?? "cut",
    lightPreset: "bright_day", target: subject, camPos: camera, camPosEnd: endCamera, fov,
    holdStyle: "authored", pushRate: loop ? 0 : .029, dofBlur: 3,
    keys: [
      {sec: startSec, camPos: camera, target: subject, fov},
      {sec: startSec + .14, durSec: Math.min(.73, endSec - startSec - .16),
        camPos: endCamera, target: subject, fov: loop ? 38 : fov - .7, roll: loop ? 0 : slide * .055},
    ],
  };
});

const actor = {
  id: "host", build: "lean", heightM: 1.69, hair: "sidePart", hairColor: "#382b45",
  skin: "#c68460", top: "apron", topColor: "#329e91", accentColor: "#f5cd77", pantsColor: "#474766",
} as const;
const sailor = {...actor, id: "sailor", hair: "sidePart", topColor: "#5d547f", accentColor: "#f0d2a5", skin: "#dba580"} as const;
const baker = {...actor, id: "baker", hair: "braids", topColor: "#b66550", accentColor: "#f0d2a5", skin: "#a96c52"} as const;
const inspector = {...actor, id: "inspector", hair: "braids", accessory: "eyeglasses", topColor: "#605785"} as const;
const beat = (startSec: number, endSec: number, gesture: ActionBeat["gesture"], lookAt: ActionBeat["lookAt"], mouth: ActionBeat["mouth"]): ActionBeat =>
  ({startSec, endSec, gesture, lookAt, mouth, brow: gesture === "pointForward" ? "raised" : "neutral"});

export const PLAN: EpisodePlanData = {
  slug: "food-holes", fps: FPS, durationSec, shots: plannedShots,
  actors: [
    {character: actor, setId: "counter", initialPos: v(.18, 0, -.61), beats: [
      beat(cue.doubt, cue.rawCenter, "pointForward", donut, "aweO"),
      beat(cue.bridge, cue.history, "nod", cracker, "smile"),
    ]},
    {character: baker, setId: "galley", initialPos: v(-.54, 0, -.60), beats: [
      beat(cue.history, cue.bakery, "idle", v(.2, 1.43, -.5), "smile"),
      beat(cue.bakery, cue.oil, "pointForward", donut, "neutral"),
    ]},
    {character: sailor, setId: "galley", initialPos: v(.52, 0, -.63), beats: [
      beat(cue.captain, cue.punch, "pointUp", v(-.31, 1.21, .1), "aweO"),
      {...beat(cue.punch, cue.contact + .68, "patSurface", "pepper-lid", "concentrate"), rightHandSocket: "pepper-lid", actionSec: 2.11},
    ]},
    {character: inspector, setId: "factory", initialPos: v(.45, .22, -.65), beats: [
      beat(cue.factory, cue.closeDock, "pointForward", v(0, 1.18, -.1), "smile"),
      beat(cue.closeDock, cue.vent, "nod", v(.15, 1.1, .1), "concentrate"),
    ]},
  ],
};
