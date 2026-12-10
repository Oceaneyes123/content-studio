import timing from "../../../../../../productions/bakit-nga-ba/mercury-drug-sa-sm/jesse-stress-revised-ending/timing.json";
import type { ActionBeat, EpisodePlanData, ShotSpec } from "../../engine";

export const FPS = 30;
export const FRAMES = Math.ceil(timing.duration_seconds * FPS);
const durationSec = FRAMES / FPS;
const snap = (sec: number) => Math.round(sec * FPS) / FPS;
const v = (x: number, y: number, z: number): [number, number, number] => [x, y, z];
const entrance = v(.15, 1.79, 6.83);
const entranceTarget = v(.48, 1.72, -.6);

export const cue = {
  hook: 0, absent: 4.46, whisper: 6.85, stakes: 9.06, question: 13.44,
  legend: 16.90, shoes: 19.36, proposal: 23.74, decline: 28.58, mallRise: 30.26,
  barred: 33.39, correction: 37.26, letter: 41.26, rent: 44.52, venture: 47.48,
  arrival: 51.70, home: 54.03, rival: 58.93, otherMalls: 62.10, contrast: 67.04,
  strategy: 69.17, inside: 73.50, outside: 75.47, loop: 77.64,
};

type Shot = {
  at: number; set: string; name: string; target: ReturnType<typeof v>; camera: ReturnType<typeof v>;
  archetype: ShotSpec["archetype"];
  fov?: number; slide?: number; transition?: ShotSpec["transitionIn"]; purpose?: ShotSpec["narrativePurpose"];
  push?: number;
  move?: {at: number; duration: number; target?: ReturnType<typeof v>; camera?: ReturnType<typeof v>; fov?: number; roll?: number};
};
const shots: Shot[] = [
  {at: cue.hook, archetype: "establishingWide", set: "mall", name: "Mall entrance and the red pharmacy across the street", target: entranceTarget, camera: entrance, fov: 61, purpose: "hook_mystery", push: .045,
    move: {at: 2.77, duration: .70, target: v(.94, 1.78, -.43), camera: v(.46, 1.82, 6.86), fov: 59}},
  {at: cue.absent, archetype: "mediumClose", set: "mall", name: "Look through the entrance at the teal pharmacy inside", target: v(-.70, 1.72, -.63), camera: v(-1.37, 1.93, 3.10), fov: 42, transition: "whipZoomIn",
    move: {at: 5.11, duration: .70, target: v(-.76, 1.89, -.72), camera: v(-1.13, 1.96, 2.99), fov: 40}},
  {at: cue.whisper, archetype: "twoShot", set: "mall", name: "One shopper leans toward the other with the rumor", target: v(.31, 1.27, 1.1), camera: v(.28, 1.52, 3.35), fov: 39},
  {at: cue.stakes, archetype: "birdsEyeOverhead", set: "model", name: "A single dispute becomes a row of mall properties", target: v(0, 1.33, -.11), camera: v(1.33, 2.47, 2.62), fov: 42, slide: -.29},
  {at: cue.question, archetype: "mediumGroup", set: "mall", name: "Follow the space between the two pharmacy fronts", target: v(-.06, 1.7, -.55), camera: v(.36, 1.83, 5.03), fov: 49},
  {at: cue.legend, archetype: "establishingWide", set: "street", name: "A 1950s storefront and a portable shoe stall", target: v(.12, 1.28, -.45), camera: v(-1.05, 1.89, 4.32), fov: 47, transition: "whipPanRight", purpose: "setup"},
  {at: cue.shoes, archetype: "macroInsert", set: "street", name: "Heel, sole and laces on the shoe seller’s table", target: v(-.68, 1.02, .24), camera: v(-1.05, 1.63, 1.76), fov: 34},
  {at: cue.proposal, archetype: "twoShot", set: "street", name: "The seller points to the open pavement by the shop", target: v(-.07, 1.40, -.07), camera: v(.35, 1.87, 3.24), fov: 43, slide: -.28},
  {at: cue.decline, archetype: "reactionMCU", set: "street", name: "The shopkeeper waves the proposal away in the imagined scene", target: v(.55, 1.36, -.69), camera: v(1.11, 1.71, 1.71), fov: 36, transition: "whipZoomIn",
    move: {at: 28.87, duration: .68, target: v(.55, 1.42, -.69), camera: v(.94, 1.67, 1.70), roll: -.043}},
  {at: cue.mallRise, archetype: "mediumClose", set: "model", name: "The small store gives way to a taller shopping complex", target: v(-.31, 1.45, -.1), camera: v(-.83, 1.96, 2.39), fov: 37},
  {at: cue.barred, archetype: "macroInsert", set: "model", name: "The rumor puts a barrier in front of the red pharmacy", target: v(.46, 1.25, .43), camera: v(.56, 1.77, 2.08), fov: 40},
  {at: cue.correction, archetype: "mediumGroup", set: "office", name: "Cut from the rumor to the historical written statement", target: v(-.12, 1.32, -.07), camera: v(.31, 2.18, 2.43), fov: 43, transition: "whipZoomIn", purpose: "payoff_reveal"},
  {at: cue.letter, archetype: "macroInsert", set: "office", name: "A letter and fountain pen stand in for the 2002 statement", target: v(-.41, 1.04, .09), camera: v(-.58, 1.74, 1.29), fov: 33},
  {at: cue.rent, archetype: "birdsEyeOverhead", set: "office", name: "Slide two different offers up to a lease without agreement", target: v(.30, 1.07, .12), camera: v(.95, 2.24, 1.13), fov: 45, push: .045,
    move: {at: 45.48, duration: .78, target: v(.19, 1.06, .32), camera: v(.63, 2.27, 1.22), fov: 45, roll: -.030}},
  {at: cue.venture, archetype: "macroInsert", set: "office", name: "The two partners bring the blue and teal folders together", target: v(0, 1.13, -.12), camera: v(-.15, 1.86, 1.85), fov: 38},
  {at: cue.arrival, archetype: "mediumClose", set: "model", name: "The teal pharmacy slides into the mall", target: v(-.46, 1.29, .33), camera: v(-.33, 1.95, 2.02), fov: 38, transition: "matchFollow",
    move: {at: 52.11, duration: .92, target: v(-.46, 1.32, .13), camera: v(-.50, 1.90, 1.91), fov: 36}},
  {at: cue.home, archetype: "establishingWide", set: "house", name: "The blue house and its teal shop share one doorstep", target: v(-.39, 1.54, -.42), camera: v(-.68, 1.89, 2.85), fov: 39, push: -.045},
  {at: cue.rival, archetype: "macroInsert", set: "house", name: "The red pharmacy tries to occupy its partner’s doorstep", target: v(.23, .95, .36), camera: v(.48, 1.57, 2.40), fov: 44, slide: -.18},
  {at: cue.otherMalls, archetype: "establishingWide", set: "other", name: "The red pharmacy has a place inside other shopping complexes", target: v(-.47, 1.70, -1), camera: v(.36, 2.06, 3.84), fov: 46, slide: -.38, transition: "whipPanLeft"},
  {at: cue.contrast, archetype: "mediumClose", set: "mall", name: "Reverse to the teal counters inside the original mall", target: v(-.68, 1.53, -.57), camera: v(-.28, 1.69, 2.31), fov: 40},
  {at: cue.strategy, archetype: "birdsEyeOverhead", set: "model", name: "Show the two businesses choosing different addresses", target: v(.15, 1.17, .13), camera: v(.42, 2.25, 2.43), fov: 42, purpose: "payoff_reveal"},
  {at: cue.inside, archetype: "mediumClose", set: "mall", name: "Teal storefront inside the mall", target: v(-.76, 1.98, -.89), camera: v(-1.21, 1.90, 3.14), fov: 34},
  {at: cue.outside, archetype: "macroInsert", set: "mall", name: "Across the street to the red storefront", target: v(1.53, 1.86, .42), camera: v(1.40, 1.83, 3.77), fov: 44, slide: -.23},
  {at: cue.loop, archetype: "establishingWide", set: "mall", name: "Return to the opening view for the unfinished line", target: entranceTarget, camera: v(.26, 1.82, 6.96), fov: 61, purpose: "loop_bridge"},
];

const plannedShots: ShotSpec[] = shots.map((shot, i) => {
  const startSec = snap(shot.at);
  const endSec = shots[i + 1] ? snap(shots[i + 1].at) : durationSec;
  const loop = shot.purpose === "loop_bridge";
  const slide = shot.slide ?? .22;
  const move = shot.move;
  const camPosEnd = loop ? entrance : move?.camera ?? v(shot.camera[0] + slide, shot.camera[1] - .02, shot.camera[2] - .045);
  const targetEnd = move?.target ?? shot.target;
  const glideStart = loop ? startSec + .10 : move ? snap(move.at) : snap(startSec + Math.min(.66, (endSec - startSec) * .31));
  const glideDuration = Math.min(move?.duration ?? .78, endSec - glideStart - 1 / FPS);
  const fov = shot.fov ?? 42;
  return {
    id: i + 1, name: shot.name, setId: shot.set, startSec, endSec, target: shot.target, targetEnd,
    archetype: shot.archetype, narrativePurpose: shot.purpose ?? "insert_proof",
    visualNewInfo: shot.name, transitionIn: shot.transition ?? "cut", lightPreset: "bright_day",
    camPos: shot.camera, camPosEnd, fov, holdStyle: "authored", pushRate: loop ? 0 : shot.push ?? .050, dofBlur: 2,
    keys: [
      {sec: startSec, camPos: shot.camera, target: shot.target, fov},
      {sec: glideStart, durSec: glideDuration, camPos: camPosEnd, target: targetEnd,
        fov: loop ? fov : move?.fov ?? fov - .8, roll: move?.roll ?? 0},
    ],
  };
});

const character = {
  id: "shopper", build: "lean", heightM: 1.66, hair: "sidePart", hairColor: "#342841",
  skin: "#bc815e", top: "apron", topColor: "#435da3", accentColor: "#efc06d", pantsColor: "#4a435b",
} as const;
const beat = (startSec: number, endSec: number, gesture: ActionBeat["gesture"], lookAt: ActionBeat["lookAt"]): ActionBeat =>
  ({startSec, endSec, gesture, lookAt, mouth: gesture === "pointForward" ? "aweO" : "neutral", brow: "neutral"});

export const PLAN: EpisodePlanData = {
  slug: "mercury-sm", fps: FPS, durationSec, shots: plannedShots,
  actors: [
    {character, setId: "mall", initialPos: v(-.03, 0, .94), beats: [beat(cue.whisper, cue.stakes, "pointForward", v(.63, 1.48, .88))]},
    {character: {...character, id: "friend", hair: "braids", skin: "#ac694e", topColor: "#ec926e", pantsColor: "#466f68"},
      setId: "mall", initialPos: v(.66, 0, .88), beats: [beat(cue.whisper, cue.stakes, "nod", v(-.03, 1.5, .94))]},
    {character: {...character, id: "seller", topColor: "#90704e", accentColor: "#d7b87b"},
      setId: "street", initialPos: v(-.72, 0, -.25), beats: [beat(cue.shoes, cue.proposal, "pointForward", v(-.74, 1.03, .24)), beat(cue.proposal, cue.decline, "pointForward", v(.60, 1.5, -.68))]},
    {character: {...character, id: "shopkeeper", skin: "#c88d65", accessory: "eyeglasses", topColor: "#664952", accentColor: "#efd69e"},
      setId: "street", initialPos: v(.54, 0, -.68), beats: [beat(cue.decline, cue.mallRise, "pointUp", v(-.70, 1.4, -.25))]},
    {character: {...character, id: "representative", topColor: "#467c92", hair: "braids", accessory: "eyeglasses"},
      setId: "office", initialPos: v(-.57, 0, -.67), beats: [beat(cue.correction, cue.letter, "pointForward", v(-.34, 1.04, .09))]},
  ],
};
